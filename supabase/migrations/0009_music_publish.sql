-- Davimaxx Music: approved uploads go live. Run after 0008.
-- The name shown on a release (an artist can publish under a stage name different from their creator profile).
alter table public.music_releases add column if not exists artist_name text;
create index if not exists music_releases_live on public.music_releases (status, released_at desc);
create index if not exists music_releases_film on public.music_releases (film_title_id) where film_title_id is not null;
create unique index if not exists music_releases_submission on public.music_releases (submission_id) where submission_id is not null;
create index if not exists music_tracks_audio_key on public.music_tracks (audio_key);
create index if not exists music_releases_cover_key on public.music_releases (cover_key) where cover_key is not null;
