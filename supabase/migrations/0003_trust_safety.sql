-- Davimaxx Step 5: parental controls, upload declarations (rights, licence, SACEM, age rating),
-- reports, moderation queue and takedown notices. Run after 0002.

-- Parental controls on the profile. The PIN is stored only as a salted hash.
alter table public.profiles
  add column parental_max_rating text check (parental_max_rating in ('TP', '10', '12', '16', '18')),
  add column parental_pin_hash text;
grant update (parental_max_rating, parental_pin_hash) on public.profiles to authenticated;

-- Uploads waiting for moderation. Every row records the rights confirmation and the
-- licence version the creator accepted, with the time.
create table public.submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('track', 'film', 'episode')),
  title text not null,
  age_rating text not null default 'TP' check (age_rating in ('TP', '10', '12', '16', '18')),
  rights_confirmed boolean not null check (rights_confirmed),
  licence_version text not null,
  licence_accepted_at timestamptz not null,
  sacem_member boolean not null default false,
  sacem_ipi text check (sacem_ipi is null or sacem_ipi ~ '^[0-9]{9,11}$'),
  iswc text,
  media_ref text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'removed')),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.submissions enable row level security;
create policy "submissions: read own" on public.submissions for select using (auth.uid() = user_id);
create policy "submissions: create own pending" on public.submissions
  for insert with check (auth.uid() = user_id and status = 'pending' and reviewed_at is null);

-- Report button. Written by the server (service role), read by moderators only.
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  item_type text not null check (item_type in ('title', 'track', 'album', 'artist')),
  item_id text not null,
  reason text not null check (reason in ('copyright', 'rating', 'hateful', 'sexual', 'illegal', 'quality', 'other')),
  details text,
  reporter_id uuid references auth.users (id) on delete set null,
  status text not null default 'open' check (status in ('open', 'resolved', 'dismissed')),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.reports enable row level security;

-- Takedown notices (LCEN / DSA). Written by the server, read by moderators only.
create table public.takedown_requests (
  id uuid primary key default gen_random_uuid(),
  claimant_name text not null,
  claimant_email text not null,
  content_url text not null,
  work text not null,
  reason text not null,
  status text not null default 'pending' check (status in ('pending', 'removed', 'rejected')),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.takedown_requests enable row level security;
