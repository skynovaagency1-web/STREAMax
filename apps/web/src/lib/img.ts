/** Hosts whose images go through /api/img (see app/api/img/route.ts). */
export const ALLOWED_IMAGE_HOSTS = [
  "commons.wikimedia.org",
  "upload.wikimedia.org",
  "thumb.wikimedia.org",
  "archive.org",
];

/** Route remote artwork through the cached image relay; other URLs are returned unchanged. */
export function img(url: string | undefined): string | undefined {
  if (!url) return url;
  try {
    const host = new URL(url).hostname;
    if (ALLOWED_IMAGE_HOSTS.includes(host)) return `/api/img?u=${encodeURIComponent(url)}`;
  } catch {
    /* relative URL */
  }
  return url;
}
