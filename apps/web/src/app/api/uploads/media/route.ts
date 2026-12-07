import { NextResponse, type NextRequest } from "next/server";
import { authEnabled } from "@/lib/env";
import { createSupabaseServer } from "@/lib/supabase/server";
import { getViewer } from "@/lib/viewer";
import { mediaBucket } from "@/lib/r2";
import { WORKER_MAX_BYTES, checkMedia, cleanName, durationOf, isUuid, mediaKey } from "@/lib/uploadRules";

/**
 * Fallback upload through the Worker (files up to 95 MB), used when the R2 API keys for direct
 * uploads (/api/uploads/media/sign) are not set. Upload one audio file or cover image of a submission to Cloudflare R2:
 *   PUT /api/uploads/media?submission=<id>&part=audio|cover&name=<file name>   (body = the file)
 * Answers 503 { configured: false } until the MEDIA bucket is bound (docs/r2-media.md);
 * the upload form then keeps the declaration and the file is collected later.
 */
export async function PUT(request: NextRequest) {
  const q = request.nextUrl.searchParams;
  const submission = q.get("submission") ?? "";
  const part = q.get("part");
  const name = cleanName(q.get("name"));
  const type = (request.headers.get("content-type") ?? "").split(";")[0].trim();
  const size = Number(request.headers.get("content-length") ?? 0);
  if (!isUuid(submission)) return NextResponse.json({ error: "Invalid upload" }, { status: 400 });
  const bad = checkMedia(part, type, size, WORKER_MAX_BYTES);
  if (bad) return NextResponse.json({ error: bad.error }, { status: bad.status });
  if (!authEnabled) return NextResponse.json({ configured: false, demo: true }, { status: 503 });

  const viewer = await getViewer();
  if (!viewer) return NextResponse.json({ error: "Sign in to upload." }, { status: 401 });
  const supabase = await createSupabaseServer();
  // Row-level security: only the uploader can read their own submission.
  const { data: row } = await supabase.from("submissions").select("id, media, status").eq("id", submission).single();
  if (!row || row.status !== "pending") return NextResponse.json({ error: "Submission not found." }, { status: 404 });

  const r2 = await mediaBucket();
  if (!r2 || !request.body) return NextResponse.json({ configured: false }, { status: 503 });
  const key = mediaKey(viewer.id, submission, part as "audio" | "cover", name);
  await r2.put(key, request.body, { httpMetadata: { contentType: type } });

  const media = [...((row.media as unknown[]) ?? []), { key, part, type, size, name, ...durationOf(q.get("duration")) }].slice(0, 60);
  await supabase.from("submissions").update({ media }).eq("id", submission);
  return NextResponse.json({ ok: true, key });
}
