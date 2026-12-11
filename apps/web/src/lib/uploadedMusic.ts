import "server-only";
import { createClient } from "@supabase/supabase-js";
import { authEnabled, supabaseAnonKey, supabaseUrl } from "@/lib/env";
import type { PlayableTrack } from "@/lib/music";

/**
 * Music uploaded by Davimaxx artists and approved by moderation (music_releases / music_tracks, status "live").
 * Files stream from R2 through /api/media/<key>. Uploaded tracks are free to stream for everyone for now.
 * Album and artist slugs are "r-<release id>" and "c-<creator id>", served by the album and artist pages.
 */

export interface UploadedRelease {
  id: string;
  slug: string;
  title: string;
  artistName: string;
  artistSlug: string;
  releaseType: string;
  genre: string | null;
  year: number;
  cover?: string;
  from: string;
  to: string;
  filmTitleId: string | null;
  tracks: PlayableTrack[];
}

// Davigoo sand / bronze pairs, so covers without art still fit the palette.
const SHADES: [string, string][] = [["#534133", "#221B17"], ["#8A7765", "#2b221c"], ["#6C5D50", "#171210"], ["#9A8875", "#3a2e25"], ["#CDB69E", "#534133"]];
const shade = (id: string) => SHADES[[...id].reduce((n, c) => n + c.charCodeAt(0), 0) % SHADES.length];

export const mediaUrl = (key: string) => `/api/media/${key.split("/").map(encodeURIComponent).join("/")}`;

interface Row {
  id: string; creator_id: string; title: string; artist_name: string | null; release_type: string; genre: string | null;
  cover_key: string | null; film_title_id: string | null; released_at: string | null; created_at: string;
  music_tracks: { id: string; position: number; title: string; duration_sec: number | null; audio_key: string }[];
}

const SELECT = "id, creator_id, title, artist_name, release_type, genre, cover_key, film_title_id, released_at, created_at, music_tracks (id, position, title, duration_sec, audio_key)";

function toRelease(r: Row): UploadedRelease {
  const [from, to] = shade(r.id);
  const cover = r.cover_key ? mediaUrl(r.cover_key) : undefined;
  const artistName = r.artist_name || "Davimaxx artist";
  const base = { slug: `r-${r.id}`, artistSlug: `c-${r.creator_id}` };
  const genres = r.genre ? [r.genre] : [];
  return {
    id: r.id, ...base, title: r.title, artistName, releaseType: r.release_type, genre: r.genre,
    year: new Date(r.released_at ?? r.created_at).getFullYear(), cover, from, to, filmTitleId: r.film_title_id,
    tracks: [...r.music_tracks].sort((a, b) => a.position - b.position).map((t) => ({
      id: t.id, title: t.title, artistName, artistSlug: base.artistSlug, albumTitle: r.title, albumSlug: base.slug,
      durationSec: t.duration_sec ?? 0, premium: false, src: mediaUrl(t.audio_key), from, to, image: cover, genres,
    })),
  };
}

async function query(filter: { column?: string; value?: string; limit?: number }): Promise<UploadedRelease[]> {
  if (!authEnabled) return [];
  try {
    const db = createClient(supabaseUrl, supabaseAnonKey, { auth: { persistSession: false } });
    let q = db.from("music_releases").select(SELECT).eq("status", "live");
    if (filter.column && filter.value) q = q.eq(filter.column, filter.value);
    const { data } = await q.order("released_at", { ascending: false }).limit(filter.limit ?? 50);
    return ((data as Row[] | null) ?? []).map(toRelease);
  } catch {
    return []; // Tables not migrated yet, or Supabase down: Music pages just show the catalogue.
  }
}

const uuid = /^[0-9a-f-]{36}$/;

export const latestUploads = (limit = 12) => query({ limit });
export const releasesForFilm = (titleId: string) => query({ column: "film_title_id", value: titleId });

export async function uploadedRelease(slug: string) {
  const id = slug.startsWith("r-") ? slug.slice(2) : "";
  return uuid.test(id) ? (await query({ column: "id", value: id }))[0] : undefined;
}

export async function uploadedArtist(slug: string) {
  const id = slug.startsWith("c-") ? slug.slice(2) : "";
  return id && id.length <= 64 ? query({ column: "creator_id", value: id }) : [];
}

/** Newest uploaded tracks, one per release first, for the Music home shelf. */
export async function latestUploadedTracks(limit = 16): Promise<PlayableTrack[]> {
  return (await latestUploads(limit)).flatMap((r) => r.tracks).slice(0, limit);
}
