-- Worldwide creator sign-up and the public contact form. Run after 0004_creator_verification.sql.
-- Both tables are written by the server (service role) only.

-- Applications from /join land in creator_applications (0004). Keep where they apply from,
-- which language they used, and their tax / payout country code.
alter table public.creator_applications
  add column if not exists country_code text not null default '',
  add column if not exists lang text not null default 'en';

-- Messages sent from /contact. The team reads them on /admin/messages.
create table public.contact_messages (
  id bigint generated always as identity primary key,
  name text not null,
  email text not null,
  topic text not null check (topic in ('viewer', 'creator', 'rights', 'press', 'partners', 'other')),
  message text not null,
  lang text not null default 'en',
  user_id uuid references auth.users (id) on delete set null,
  handled boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.contact_messages enable row level security;
create index contact_messages_created_idx on public.contact_messages (created_at desc);
