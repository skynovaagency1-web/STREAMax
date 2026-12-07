import { NextResponse, type NextRequest } from "next/server";
import { authEnabled } from "@/lib/env";
import { objectSize } from "@/lib/r2";
import { checkMedia, cleanName, durationOf, isUuid } from "@/lib/uploadRules";
import { createSupabaseServer } from "@/lib/supabase/server";
import { getViewer } from "@/lib/viewer";

/**
 * Direct upload, step 2: POST { submission, key, part, type, name } once the browser's PUT to R2 finished.
 * Checks the object really is in the bucket, under this user's folder, then saves it on the submission.
 */
export async function POST(request: NextRequest) {
  const b = (await request.json().catch(() => null)) as { submission?: string; key?: string; part?: string; type?: string; name?: string; durationSec?: number } | null;
  const submission = String(b?.submission ?? "");
  const key = String(b?.key ?? "");
  const type = String(b?.type ?? "").split(";")[0].trim();
  if (!authEnabled) return NextResponse.json({ configured: false, demo: true }, { status: 503 });
  const viewer = await getViewer();
  if (!viewer) return NextResponse.json({ error: "Sign in to upload." }, { status: 401 });
  if (!isUuid(submission) || !key.startsWith(`uploads/${viewer.id}/${submission}/${b?.part}-`) || key.includes("..")) {
    return NextResponse.json({ error: "Invalid upload" }, { status: 400 });
  }
  const size = await objectSize(key);
  if (!size) return NextResponse.json({ error: "The file did not reach storage. Please try again." }, { status: 409 });
  const bad = checkMedia(b?.part, type, size);
  if (bad) return NextResponse.json({ error: bad.error }, { status: bad.status });

  const supabase = await createSupabaseServer();
  const { data: row } = await supabase.from("submissions").select("id, media, status").eq("id", submission).single();
  if (!row || row.status !== "pending") return NextResponse.json({ error: "Submission not found." }, { status: 404 });
  const media = [...((row.media as unknown[]) ?? []), { key, part: b!.part, type, size, name: cleanName(b?.name), ...durationOf(b?.durationSec) }].slice(0, 60);
  await supabase.from("submissions").update({ media }).eq("id", submission);
  return NextResponse.json({ ok: true, key });
}
