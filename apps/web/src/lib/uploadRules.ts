/** What the music upload accepts. Shared by the direct (presigned) route and the Worker fallback route. */
export const AUDIO_MAX_BYTES = 2 * 1024 * 1024 * 1024; // 2 GB: long WAV/FLAC albums, uploaded straight to R2.
export const COVER_MAX_BYTES = 20 * 1024 * 1024;
export const WORKER_MAX_BYTES = 95 * 1024 * 1024; // Workers accept request bodies up to 100 MB on the base plans.

const TYPES = /^(audio\/(mpeg|mp3|wav|x-wav|wave|flac|x-flac|aac|mp4|x-m4a|ogg)|image\/(jpeg|png|webp))$/;

export type MediaPart = "audio" | "cover";

export function cleanName(name: string | null | undefined) {
  return (name ?? "file").replace(/[^\w.-]+/g, "_").slice(-120) || "file";
}

/** Returns an error message, or null when the file is acceptable. */
export function checkMedia(part: unknown, type: string, size: number, maxBytes?: number): { error: string; status: number } | null {
  if (part !== "audio" && part !== "cover") return { error: "Invalid upload", status: 400 };
  if (!TYPES.test(type) || (part === "cover") !== type.startsWith("image/")) {
    return { error: "Audio must be WAV, FLAC, MP3 or AAC; cover art JPG, PNG or WebP.", status: 415 };
  }
  const max = maxBytes ?? (part === "cover" ? COVER_MAX_BYTES : AUDIO_MAX_BYTES);
  if (!size || size > max) return { error: `Files must be under ${Math.round(max / 1024 / 1024)} MB.`, status: 413 };
  return null;
}

export const isUuid = (s: string) => /^[0-9a-f-]{36}$/.test(s);

export const mediaKey = (userId: string, submission: string, part: MediaPart, name: string) =>
  `uploads/${userId}/${submission}/${part}-${Date.now().toString(36)}-${cleanName(name)}`;

/** Track length the browser measured, kept only when it is sensible (up to 6 h). */
export function durationOf(v: unknown): { durationSec?: number } {
  const n = Math.round(Number(v));
  return n > 0 && n < 6 * 3600 ? { durationSec: n } : {};
}
