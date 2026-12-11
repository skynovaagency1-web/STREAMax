import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { authEnabled, supabaseAnonKey, supabaseUrl } from "@/lib/env";
import { mediaBucket, presign } from "@/lib/r2";

/**
 * Streams the audio and cover art of LIVE Davimaxx Music releases from R2.
 * Only keys saved on a live release are served (row-level security on music_releases / music_tracks),
 * so files still in moderation stay private.
 * - With the R2 API keys set: 302 to a short-lived signed R2 URL. The browser then talks to R2 directly
 *   (Range requests for seeking, zero egress fees, no Worker time per byte).
 * - Otherwise: streamed through the MEDIA binding, with Range support.
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ key: string[] }> }) {
  const key = (await params).key.map(decodeURIComponent).join("/");
  if (!authEnabled || !key.startsWith("uploads/") || key.includes("..")) return new NextResponse(null, { status: 404 });

  const db = createClient(supabaseUrl, supabaseAnonKey, { auth: { persistSession: false } });
  const [track, cover] = await Promise.all([
    db.from("music_tracks").select("id").eq("audio_key", key).limit(1),
    db.from("music_releases").select("id").eq("cover_key", key).limit(1),
  ]);
  if (!track.data?.length && !cover.data?.length) return new NextResponse(null, { status: 404 });

  const signed = await presign("GET", key, { expires: 3600 });
  if (signed) {
    return NextResponse.redirect(signed, { status: 302, headers: { "cache-control": "private, max-age=1800" } });
  }

  const r2 = await mediaBucket();
  if (!r2) return new NextResponse(null, { status: 503 });
  const range = parseRange(request.headers.get("range"));
  const obj = await r2.get(key, range ? { range } : undefined);
  if (!obj) return new NextResponse(null, { status: 404 });
  const headers = new Headers({
    "content-type": obj.httpMetadata?.contentType ?? "application/octet-stream",
    "accept-ranges": "bytes",
    "cache-control": "public, max-age=86400",
    etag: obj.httpEtag,
  });
  if (range) {
    const start = "offset" in range ? range.offset : Math.max(obj.size - range.suffix, 0);
    const end = "length" in range && range.length !== undefined ? Math.min(start + range.length, obj.size) - 1 : obj.size - 1;
    headers.set("content-range", `bytes ${start}-${end}/${obj.size}`);
    headers.set("content-length", String(end - start + 1));
    return new NextResponse(obj.body, { status: 206, headers });
  }
  headers.set("content-length", String(obj.size));
  return new NextResponse(obj.body, { status: 200, headers });
}

type R2Range = { offset: number; length?: number } | { suffix: number };

function parseRange(h: string | null): R2Range | undefined {
  const m = h?.match(/^bytes=(\d*)-(\d*)$/);
  if (!m || (!m[1] && !m[2])) return undefined;
  if (!m[1]) return { suffix: Number(m[2]) };
  const offset = Number(m[1]);
  return m[2] ? { offset, length: Number(m[2]) - offset + 1 } : { offset };
}
