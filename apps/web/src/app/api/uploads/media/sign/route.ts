import { NextResponse, type NextRequest } from "next/server";
import { authEnabled } from "@/lib/env";
import { presign, presignEnabled } from "@/lib/r2";
import { checkMedia, isUuid, mediaKey } from "@/lib/uploadRules";
import { createSupabaseServer } from "@/lib/supabase/server";
import { getViewer } from "@/lib/viewer";

/**
 * Direct upload, step 1: POST { submission, part, name, type, size } -> { url, key }.
 * The browser then PUTs the file straight to R2 with that URL (no Worker in between, up to 2 GB)
 * and calls /api/uploads/media/complete. Answers 503 { direct: false } when the R2 API keys are not
 * set, so the form falls back to the Worker route (files up to 95 MB).
 */
export async function POST(request: NextRequest) {
  const b = (await request.json().catch(() => null)) as { submission?: string; part?: string; name?: string; type?: string; size?: number } | null;
  const submission = String(b?.submission ?? "");
  const type = String(b?.type ?? "").split(";")[0].trim();
  if (!isUuid(submission)) return NextResponse.json({ error: "Invalid upload" }, { status: 400 });
  const bad = checkMedia(b?.part, type, Number(b?.size ?? 0));
  if (bad) return NextResponse.json({ error: bad.error }, { status: bad.status });
  if (!authEnabled || !presignEnabled()) return NextResponse.json({ direct: false }, { status: 503 });

  const viewer = await getViewer();
  if (!viewer) return NextResponse.json({ error: "Sign in to upload." }, { status: 401 });
  // Row-level security: only the uploader sees their own submission.
  const { data: row } = await (await createSupabaseServer()).from("submissions").select("id, status").eq("id", submission).single();
  if (!row || row.status !== "pending") return NextResponse.json({ error: "Submission not found." }, { status: 404 });

  const key = mediaKey(viewer.id, submission, b!.part as "audio" | "cover", String(b?.name ?? "file"));
  const url = await presign("PUT", key, { expires: 3600, contentType: type });
  if (!url) return NextResponse.json({ direct: false }, { status: 503 });
  return NextResponse.json({ url, key });
}
