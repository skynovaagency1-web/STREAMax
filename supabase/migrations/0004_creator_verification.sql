-- Creator verification: artists and filmmakers apply, the Davimaxx team checks a list and verifies them.
-- Run after 0003_trust_safety.sql. Read and written by the server (service role) only; creators read
-- their own application through the dashboard.

create table public.creator_applications (
  id text primary key default gen_random_uuid()::text,
  user_id uuid unique references auth.users (id) on delete set null,
  creator_id text references public.creators (id) on delete set null,
  kind text not null check (kind in ('artist', 'filmmaker')),
  name text not null,
  legal_name text not null,
  email text not null,
  country text not null default '',
  city text not null default '',
  status text not null default 'pending'
    check (status in ('pending', 'in_review', 'changes_requested', 'verified', 'rejected', 'suspended')),
  genres text[] not null default '{}',
  bio text not null default '',
  links jsonb not null default '[]',      -- [{label, url}]
  checks jsonb not null default '{}',     -- {identity: true, rights: false, ...}
  documents jsonb not null default '[]',  -- [{name, kind, uploadedAt, state}] (files live in R2)
  flags text[] not null default '{}',
  reviewed_by text,
  reviewed_at timestamptz,
  applied_at timestamptz not null default now()
);
alter table public.creator_applications enable row level security;

create policy "creators read their own application" on public.creator_applications
  for select using (auth.uid() = user_id);

-- Admin notes and every decision, newest last.
create table public.creator_notes (
  id bigint generated always as identity primary key,
  application_id text not null references public.creator_applications (id) on delete cascade,
  author text not null,
  text text not null,
  created_at timestamptz not null default now()
);
alter table public.creator_notes enable row level security;
