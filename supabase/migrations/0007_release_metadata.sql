-- Release details from the Creator Studio "New release" wizard
-- (year, genre, credits, pricing, ISRC, tags, tracklist, soundtrack links).
alter table public.submissions
  add column if not exists metadata jsonb not null default '{}'::jsonb;
