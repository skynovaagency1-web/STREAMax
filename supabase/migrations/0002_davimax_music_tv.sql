-- Davimaxx: Music + TV on one account. Rentals, tips, creator payouts (70/30), music library.
-- Run after 0001_profiles.sql, in the Supabase SQL editor (or `supabase db push`).

-- Music Premium is its own subscription, next to the TV plan.
alter table public.profiles
  add column music_premium boolean not null default false,
  add column music_subscription_id text unique,
  add column music_subscription_status text;

-- Creators (artists and filmmakers). `id` is text so demo catalogue ids (e.g. 'c-ayo') also fit.
create table public.creators (
  id text primary key default gen_random_uuid()::text,
  user_id uuid unique references auth.users (id) on delete set null,
  name text not null,
  kind text not null default 'both' check (kind in ('artist', 'filmmaker', 'both')),
  stripe_account_id text unique,
  payouts_enabled boolean not null default false,
  created_at timestamptz not null default now()
);

-- TV rentals (48h) and purchases. Written only by the Stripe webhook.
create table public.purchases (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  title_id text not null,
  kind text not null check (kind in ('rent', 'buy')),
  amount_cents integer not null,
  stripe_session_id text unique,
  created_at timestamptz not null default now()
);
create index purchases_user on public.purchases (user_id);

-- Tips to artists. Written only by the Stripe webhook.
create table public.tips (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users (id) on delete set null,
  artist_id text not null,
  amount_cents integer not null,
  stripe_session_id text unique,
  created_at timestamptz not null default now()
);

-- Earnings ledger: every sale or tip, already split 70 (creator) / 30 (Davimaxx).
create table public.earnings (
  id bigint generated always as identity primary key,
  creator_id text not null references public.creators (id),
  source text not null check (source in ('rental', 'purchase', 'tip', 'subscription-pool')),
  gross_cents integer not null check (gross_cents >= 0),
  creator_cents integer not null,
  platform_cents integer not null,
  stripe_ref text unique,
  created_at timestamptz not null default now(),
  check (creator_cents + platform_cents = gross_cents)
);
create index earnings_creator_month on public.earnings (creator_id, created_at);

-- Monthly statements and Stripe Connect transfers.
create table public.payouts (
  id bigint generated always as identity primary key,
  creator_id text not null references public.creators (id),
  month text not null,
  payout_cents integer not null,
  platform_cents integer not null,
  statement jsonb not null,
  stripe_transfer_id text,
  status text not null check (status in ('paid', 'held')),
  created_at timestamptz not null default now(),
  unique (creator_id, month)
);

-- Processed Stripe webhook events (so a repeated event is handled once).
create table public.stripe_events (
  id text primary key,
  type text not null,
  received_at timestamptz not null default now()
);

-- Music library: follows, liked tracks, playlists.
create table public.follows (
  user_id uuid not null references auth.users (id) on delete cascade,
  artist_id text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, artist_id)
);

create table public.liked_tracks (
  user_id uuid not null references auth.users (id) on delete cascade,
  track_id text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, track_id)
);

create table public.playlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  track_ids text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Row-level security.
alter table public.creators enable row level security;
alter table public.purchases enable row level security;
alter table public.tips enable row level security;
alter table public.earnings enable row level security;
alter table public.payouts enable row level security;
alter table public.stripe_events enable row level security;
alter table public.follows enable row level security;
alter table public.liked_tracks enable row level security;
alter table public.playlists enable row level security;

-- Money tables: users can read their own rows; only the server (service role) writes.
create policy "purchases: read own" on public.purchases for select using (auth.uid() = user_id);
create policy "tips: read own" on public.tips for select using (auth.uid() = user_id);
create policy "creators: read own" on public.creators for select using (auth.uid() = user_id);
create policy "earnings: creator reads own" on public.earnings for select
  using (exists (select 1 from public.creators c where c.id = creator_id and c.user_id = auth.uid()));
create policy "payouts: creator reads own" on public.payouts for select
  using (exists (select 1 from public.creators c where c.id = creator_id and c.user_id = auth.uid()));
-- stripe_events: no policies, server only.

-- Library tables: users manage their own rows.
create policy "follows: own" on public.follows for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "liked: own" on public.liked_tracks for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "playlists: own" on public.playlists for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- The profile columns above are billing state: still only writable by the server.
