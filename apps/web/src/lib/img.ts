/** Hosts whose images go through /api/img (see app/api/img/route.ts). */
export const ALLOWED_IMAGE_HOSTS = [
  "commons.wikimedia.org",
  "upload.wikimedia.org",
  "thumb.wikimedia.org",
  "archive.org",
];

/** True for an allow-listed host or any archive.org mirror (downloads redirect to iaNNN.us.archive.org). */
export function allowedImageHost(host: string): boolean {
  return ALLOWED_IMAGE_HOSTS.includes(host) || host.endsWith(".archive.org");
}

/** Route remote artwork through the cached image relay; other URLs are returned unchanged. */
export function img(url: string | undefined): string | undefined {
  if (!url) return url;
  try {
    const host = new URL(url).hostname;
    if (allowedImageHost(host)) return `/api/img?u=${encodeURIComponent(url)}`;
  } catch {
    /* relative URL */
  }
  return url;
}

/** Same relay, for audio we need to decode in the browser (karaoke backing tracks). */
export const relay = img;
