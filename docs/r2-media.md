# Music files on Cloudflare R2

Davimaxx Music stores uploaded audio and 1:1 cover art in a Cloudflare R2 bucket.
The code is ready; storage switches on once the bucket exists and is bound to the Worker.
Until then, uploads still save the declaration (rights, licence, metadata) and the form finishes normally.

## Switch it on

1. Cloudflare dashboard → **R2 Object Storage** → **Create bucket**, name it `davimax-media` (location: Europe).
2. Add the binding to `apps/web/wrangler.jsonc` (only after step 1: a binding to a missing bucket fails the deploy):

   ```jsonc
   "r2_buckets": [{ "binding": "MEDIA", "bucket_name": "davimax-media" }]
   ```

3. Run migrations `0008_music_usage.sql` and `0009_music_publish.sql` in Supabase.
4. Push to `main`. Uploads up to 95 MB now work (through the Worker).

### Big files: direct uploads (recommended)

5. R2 → **Manage R2 API tokens** → **Create API token**, permission *Object Read & Write*, bucket `davimax-media`.
6. Worker `streamax` → Settings → Variables and secrets, add as **secrets**:
   `R2_ACCOUNT_ID` (your account id), `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` (and `R2_BUCKET` only if the bucket has another name).
7. Bucket `davimax-media` → Settings → **CORS policy**:

   ```json
   [{ "AllowedOrigins": ["https://davimaxx.com", "https://music.davimaxx.com", "https://streamax.skynovaagency.workers.dev"],
      "AllowedMethods": ["PUT", "GET", "HEAD"], "AllowedHeaders": ["content-type", "range"], "MaxAgeSeconds": 3600 }]
   ```

Now the browser sends files straight to R2 with a signed URL (up to 2 GB, nothing passes through the Worker),
and listeners stream straight from R2 (seeking works, no egress fees).

## How a track goes live

1. Creator Studio → New release: declaration saved (`/api/uploads`), then each file goes to R2
   (`/api/uploads/media/sign` → PUT to R2 → `/api/uploads/media/complete`, or `/api/uploads/media` as fallback).
   Keys land in `uploads/<user>/<submission>/…` and on `submissions.media`, with the track length measured in the browser.
2. A moderator approves it in `/admin/moderation`. `lib/musicPublish.ts` then creates the `music_releases` and
   `music_tracks` rows (status `live`), a `content_owners` row per track (who gets the 70%), and, when the
   creator linked a Davimaxx film, a `film_soundtracks` row. Rejecting takes the release off again.
3. It shows on Music home ("New from Davimaxx artists"), on `/music/album/r-<id>`, `/music/artist/c-<creator>`,
   and in the film's soundtrack section on Davimaxx TV.
4. Files play through `/api/media/<key>`, which serves only keys of live releases: a signed R2 URL when the API
   keys are set, otherwise streamed through the binding with HTTP Range support.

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
