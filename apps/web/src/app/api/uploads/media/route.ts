import { NextResponse, type NextRequest } from "next/server";
import { authEnabled } from "@/lib/env";
import { createSupabaseServer } from "@/lib/supabase/server";
import { getViewer } from "@/lib/viewer";

/** Minimal shape of the Cloudflare R2 binding, so this builds without the workers types. */
interface R2Bucket {
  put(key: string, value: ReadableStream | ArrayBuffer, options?: { httpMetadata?: { contentType?: string } }): Promise<unknown>;
}

const MAX_BYTES = 95 * 1024 * 1024; // Workers accept request bodies up to 100 MB on the base plans.
const TYPES = /^(audio\/(mpeg|mp3|wav|x-wav|wave|flac|x-flac|aac|mp4|x-m4a|ogg)|image\/(jpeg|png|webp))$/;

async function bucket(): Promise<R2Bucket | null> {
  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    const { env } = await getCloudflareContext({ async: true });
    return ((env as Record<string, unknown>).MEDIA as R2Bucket | undefined) ?? null;
  } catch {
    return null;
  }
}

/**
 * Upload one audio file or cover image of a submission to Cloudflare R2:
 *   PUT /api/uploads/media?submission=<id>&part=audio|cover&name=<file name>   (body = the file)
 * Answers 503 { configured: false } until the MEDIA bucket is bound (docs/r2-media.md);
 * the upload form then keeps the declaration and the file is collected later.
 */
export async function PUT(request: NextRequest) {
  const q = request.nextUrl.searchParams;
  const submission = q.get("submission") ?? "";
  const part = q.get("part");
  const name = (q.get("name") ?? "file").replace(/[^\w.-]+/g, "_").slice(-120);
  const type = (request.headers.get("content-type") ?? "").split(";")[0].trim();
  const size = Number(request.headers.get("content-length") ?? 0);
  if (!/^[0-9a-f-]{36}$/.test(submission) || (part !== "audio" && part !== "cover")) {
    return NextResponse.json({ error: "Invalid upload" }, { status: 400 });
  }
  if (!TYPES.test(type) || (part === "cover") !== type.startsWith("image/")) {
    return NextResponse.json({ error: "Audio must be WAV, FLAC, MP3 or AAC; cover art JPG, PNG or WebP." }, { status: 415 });
  }
  if (!size || size > MAX_BYTES) return NextResponse.json({ error: "Files must be under 95 MB." }, { status: 413 });
  if (!authEnabled) return NextResponse.json({ configured: false, demo: true }, { status: 503 });

  const viewer = await getViewer();
  if (!viewer) return NextResponse.json({ error: "Sign in to upload." }, { status: 401 });
  const supabase = await createSupabaseServer();
  // Row-level security: only the uploader can read their own submission.
  const { data: row } = await supabase.from("submissions").select("id, media, status").eq("id", submission).single();
  if (!row || row.status !== "pending") return NextResponse.json({ error: "Submission not found." }, { status: 404 });

  const r2 = await bucket();
  if (!r2 || !request.body) return NextResponse.json({ configured: false }, { status: 503 });
  const key = `uploads/${viewer.id}/${submission}/${part}-${Date.now().toString(36)}-${name}`;
  await r2.put(key, request.body, { httpMetadata: { contentType: type } });

  const media = [...((row.media as unknown[]) ?? []), { key, part, type, size, name }].slice(0, 60);
  await supabase.from("submissions").update({ media }).eq("id", submission);
  return NextResponse.json({ ok: true, key });
}
