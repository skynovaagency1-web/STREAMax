import "server-only";
import { TITLES } from "@davimax/core";
import { createSupabaseAdmin } from "@/lib/supabase/server";

interface MediaItem { key: string; part: "audio" | "cover"; name?: string; durationSec?: number }

const RELEASE_TYPES = ["single", "ep", "album", "soundtrack"] as const;

/** The Davimaxx TV title a "Link to a film" answer points to (name, slug or /title/<slug> link), if any. */
export function matchFilm(answer: string | undefined) {
  const a = (answer ?? "").trim().toLowerCase();
  if (!a) return undefined;
  const slug = a.match(/\/title\/([\w-]+)/)?.[1];
  return TITLES.find((t) => t.slug === (slug ?? a) || t.name.toLowerCase() === a);
}

const trackTitle = (fileName: string | undefined, i: number) =>
  (fileName ?? "").replace(/\.[a-z0-9]{2,5}$/i, "").replace(/^\d+[\s._-]+/, "").replace(/[_]+/g, " ").trim() || `Track ${i + 1}`;

/**
 * A moderator approved a music submission: create its release and tracks (status "live"), record who
 * gets paid for each track (content_owners, used by the 70% usage settlement) and link it to its film.
 * Safe to run twice. Films and episodes are not handled here (they go to Stream/Mux).
 */
export async function publishMusicSubmission(id: string): Promise<{ ok: boolean; reason?: string }> {
  const db = createSupabaseAdmin();
  const { data: sub } = await db.from("submissions").select("*").eq("id", id).single();
  if (!sub || sub.kind !== "track") return { ok: false, reason: "not a music submission" };

  const existing = await db.from("music_releases").select("id").eq("submission_id", id).maybeSingle();
  if (existing.data) {
    await db.from("music_releases").update({ status: "live" }).eq("id", existing.data.id);
    return { ok: true };
  }

  const media = (sub.media as MediaItem[] | null) ?? [];
  const audio = media.filter((m) => m.part === "audio");
  if (!audio.length) return { ok: false, reason: "no audio file uploaded yet" };
  const cover = media.find((m) => m.part === "cover");
  const meta = (sub.metadata as Record<string, string> | null) ?? {};
  const artistName = (meta.artist || "").slice(0, 120);

  // The uploader's creator profile (created on first release).
  let { data: creator } = await db.from("creators").select("id, name").eq("user_id", sub.user_id).maybeSingle();
  if (!creator) {
    const made = await db.from("creators").insert({ user_id: sub.user_id, name: artistName || sub.title, kind: "artist" }).select("id, name").single();
    creator = made.data;
  }
  if (!creator) return { ok: false, reason: "could not create the creator profile" };

  const film = matchFilm(meta.scoreOf);
  const type = RELEASE_TYPES.find((t) => t === meta.releaseType) ?? (audio.length > 1 ? "album" : "single");
  const { data: release, error } = await db.from("music_releases").insert({
    creator_id: creator.id,
    submission_id: id,
    title: sub.title,
    artist_name: artistName || creator.name,
    release_type: type,
    genre: meta.genre || null,
    cover_key: cover?.key ?? null,
    film_title_id: film?.id ?? null,
    film_sync_allowed: Boolean(sub.film_sync_allowed),
    film_sync_composer_bps: sub.film_sync_composer_bps ?? null,
    status: "live",
    released_at: new Date().toISOString(),
  }).select("id").single();
  if (error || !release) return { ok: false, reason: error?.message ?? "could not create the release" };

  const { data: tracks } = await db.from("music_tracks").insert(audio.map((m, i) => ({
    release_id: release.id,
    position: i + 1,
    title: audio.length === 1 ? sub.title : trackTitle(m.name, i),
    isrc: i === 0 ? meta.isrc || null : null,
    iswc: i === 0 ? sub.iswc : null,
    duration_sec: m.durationSec ? Math.round(m.durationSec) : null,
    audio_key: m.key,
  }))).select("id, position");

  if (tracks?.length) {
    await db.from("content_owners").upsert(tracks.map((t) => ({ content_type: "music_track", content_id: t.id, creator_id: creator!.id })));
    if (film) {
      await db.from("film_soundtracks").upsert(tracks.map((t) => ({
        title_id: film.id, track_id: t.id, position: 100 + t.position,
        kind: type === "soundtrack" ? "score" : "featured",
      })));
    }
  }
  return { ok: true };
}

/** A moderator rejected or removed a submission that was live: take its release off Davimaxx Music. */
export async function unpublishMusicSubmission(id: string) {
  await createSupabaseAdmin().from("music_releases").update({ status: "removed" }).eq("submission_id", id);
}
