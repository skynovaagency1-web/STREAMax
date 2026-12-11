-- "License for Davimaxx films": a composer lets Davimaxx filmmakers use a track.
-- When a film uses it, the film's creator share (70%) is split: composer gets film_sync_composer_bps of it.
alter table public.submissions
  add column if not exists film_sync_allowed boolean not null default false,
  add column if not exists film_sync_composer_bps integer
    check (film_sync_composer_bps is null or film_sync_composer_bps between 1000 and 5000);
