# Music files on Cloudflare R2

Davimax Music stores uploaded audio and 1:1 cover art in a Cloudflare R2 bucket.
The code is ready; storage switches on once the bucket exists and is bound to the Worker.
Until then, uploads still save the declaration (rights, licence, metadata) and the form finishes normally.

## Switch it on (5 minutes)

1. Cloudflare dashboard → **R2 Object Storage** → **Create bucket**, name it `davimax-media` (location: Europe).
2. Add the binding to `apps/web/wrangler.jsonc`:

   ```jsonc
   "r2_buckets": [{ "binding": "MEDIA", "bucket_name": "davimax-media" }]
   ```

   Only add this after step 1: a binding to a bucket that does not exist makes the deploy fail.
3. Run migration `supabase/migrations/0008_music_usage.sql` in Supabase.
4. Push to `main`. Uploads from the Creator Studio now go to `uploads/<user>/<submission>/…` in the bucket,
   and the keys are saved on the submission (`submissions.media`).

## Playing the files

Keep the bucket private. When a release is approved, copy its files to a `public/` prefix served on a
custom domain (for example `media.davimax.com`, R2 → bucket → Settings → Custom domains) and save the
key in `music_tracks.audio_key` / `music_releases.cover_key`. R2 has no egress fees, which is why it
suits streaming audio.

## Limits

- Files up to 95 MB each (the Worker request limit). Fine for WAV singles; long albums upload track by track.
- Films are not sent through this route: they go to Cloudflare Stream or Mux (direct uploads), planned separately.

## Listen and watch time

Both players send `POST /api/usage/heartbeat` every 30 s of real playback:

```json
{ "content_type": "music_track", "content_id": "satie-gnossienne-1", "seconds_consumed": 30 }
```

`record_usage()` stores at most one beat every 25 s per signed-in user. At month end the payout job runs

```sql
select * from public.usage_settlement('2026-12-01', 'music_track', <pool in cents>);
```

which returns each creator's seconds and their part of the 70% creator share. Ads are not counted as watch time.
