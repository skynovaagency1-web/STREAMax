-- Davimaxx Music releases, film soundtracks and listen/watch-time tracking.
-- Run after 0007. Audio and cover files live in Cloudflare R2 (see docs/r2-media.md);
-- these tables keep only the object keys.

-- Uploaded files of a submission (R2 object keys, sizes, types).
alter table public.submissions
  add column if not exists media jsonb not null default '[]'::jsonb;

-- A music release (single, EP, album or film soundtrack), created when a submission is approved.
create table if not exists public.music_releases (
  id uuid primary key default gen_random_uuid(),
  creator_id text not null references public.creators (id),
  submission_id uuid references public.submissions (id) on delete set null,
  title text not null,
  release_type text not null check (release_type in ('single', 'ep', 'album', 'soundtrack')),
  genre text,
  cover_key text,                       -- R2 key of the 1:1 cover art
  film_title_id text,                   -- optional: the Davimaxx TV title this release scores
  film_sync_allowed boolean not null default false,
  film_sync_composer_bps integer check (film_sync_composer_bps between 1000 and 5000),
  status text not null default 'pending' check (status in ('pending', 'live', 'removed')),
  released_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists music_releases_creator on public.music_releases (creator_id);

create table if not exists public.music_tracks (
  id uuid primary key default gen_random_uuid(),
  release_id uuid not null references public.music_releases (id) on delete cascade,
  position integer not null default 1,
  title text not null,
  isrc text,
  iswc text,
  duration_sec integer,
  audio_key text not null,              -- R2 key of the audio file
  created_at timestamptz not null default now(),
  unique (release_id, position)
);

-- Music shown on a film or series page. Ids are text so catalogue ids ('pd-nosferatu', 'satie-gnossienne-1') fit too.
create table if not exists public.film_soundtracks (
  title_id text not null,
  track_id text not null,
  kind text not null default 'featured' check (kind in ('featured', 'score', 'synced')),
  composer_bps integer check (composer_bps between 1000 and 5000), -- set when kind = 'synced'
  position integer not null default 1,
  primary key (title_id, track_id)
);

-- Who gets paid for a piece of content (filled when a submission is approved; catalogue items too).
create table if not exists public.content_owners (
  content_type text not null check (content_type in ('music_track', 'video')),
  content_id text not null,
  creator_id text not null references public.creators (id),
  primary key (content_type, content_id)
);

-- Heartbeats: one row per 30 s of real playback, sent by the players.
create table if not exists public.usage_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  content_type text not null check (content_type in ('music_track', 'video')),
  content_id text not null check (length(content_id) <= 120),
  seconds integer not null check (seconds between 1 and 60),
  created_at timestamptz not null default now()
);
create index if not exists usage_events_month on public.usage_events (content_type, created_at);
create index if not exists usage_events_user on public.usage_events (user_id, created_at desc);

alter table public.music_releases enable row level security;
alter table public.music_tracks enable row level security;
alter table public.film_soundtracks enable row level security;
alter table public.content_owners enable row level security;
alter table public.usage_events enable row level security;
create policy "music_releases: public read live" on public.music_releases for select using (status = 'live');
create policy "music_tracks: public read live" on public.music_tracks for select
  using (exists (select 1 from public.music_releases r where r.id = release_id and r.status = 'live'));
create policy "film_soundtracks: public read" on public.film_soundtracks for select using (true);
create policy "usage_events: read own" on public.usage_events for select using (auth.uid() = user_id);

-- Record one heartbeat for the signed-in user. At most one beat every 25 s per user,
-- so a tampered client cannot inflate listen time.
create or replace function public.record_usage(p_content_type text, p_content_id text, p_seconds integer)
returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return false; end if;
  if exists (
    select 1 from usage_events where user_id = auth.uid() and created_at > now() - interval '25 seconds'
  ) then return false; end if;
  insert into usage_events (user_id, content_type, content_id, seconds)
  values (auth.uid(), p_content_type, left(p_content_id, 120), least(greatest(p_seconds, 1), 30));
  return true;
end $$;
revoke all on function public.record_usage(text, text, integer) from public, anon;
grant execute on function public.record_usage(text, text, integer) to authenticated;

-- Monthly settlement: each creator's share of a revenue pool, pro rata to listen/watch time.
-- 70% of the pool goes to creators, Davimaxx keeps 30%. Run by the payout job (service role) like:
--   select * from public.usage_settlement('2026-12-01', 'music_track', 1250000);
-- Film-sync splits (composer share of a film's 70%) are applied afterwards by splitFilmSync in @davimax/core.
create or replace function public.usage_settlement(p_month date, p_content_type text, p_pool_cents bigint)
returns table (creator_id text, seconds bigint, creator_cents bigint)
language sql stable security definer set search_path = public as $$
  with per_creator as (
    select o.creator_id, sum(e.seconds)::bigint as seconds
    from usage_events e
    join content_owners o on o.content_type = e.content_type and o.content_id = e.content_id
    where e.content_type = p_content_type
      and e.created_at >= date_trunc('month', p_month)
      and e.created_at < date_trunc('month', p_month) + interval '1 month'
    group by o.creator_id
  ), total as (select sum(seconds) as s from per_creator)
  select p.creator_id, p.seconds, floor(p_pool_cents * 0.70 * p.seconds / nullif(t.s, 0))::bigint
  from per_creator p cross join total t
  order by p.seconds desc;
$$;
revoke all on function public.usage_settlement(date, text, bigint) from public, anon, authenticated;

-- The uploader may attach file keys to their own pending submission, and nothing else.
revoke update on public.submissions from authenticated;
grant update (media) on public.submissions to authenticated;
create policy "submissions: attach media to own pending" on public.submissions
  for update using (auth.uid() = user_id and status = 'pending')
  with check (auth.uid() = user_id and status = 'pending');
