import { NextResponse, type NextRequest } from "next/server";
import { CREATOR_LICENCE_VERSION, validateUpload, type UploadDeclaration } from "@davimax/core";
import { authEnabled } from "@/lib/env";
import { createSupabaseServer } from "@/lib/supabase/server";
import { getViewer } from "@/lib/viewer";

/**
 * Upload declaration: rights, licence, rating and SACEM details are checked on the
 * server, then the upload enters the moderation queue as "pending".
 * Music files then go to Cloudflare R2 through /api/uploads/media; films will use Cloudflare Stream or Mux.
 */
export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as UploadDeclaration | null;
  if (!body) return NextResponse.json({ errors: ["Invalid request"] }, { status: 400 });
  const errors = validateUpload(body);
  if (errors.length) return NextResponse.json({ errors }, { status: 400 });
  if (!authEnabled) return NextResponse.json({ ok: true, status: "pending", demo: true });

  const viewer = await getViewer();
  if (!viewer) return NextResponse.json({ errors: ["Sign in to upload."] }, { status: 401 });
  const supabase = await createSupabaseServer();
  const { data: row, error } = await supabase.from("submissions").insert({
    user_id: viewer.id,
    kind: body.kind,
    title: body.title.trim().slice(0, 200),
    age_rating: body.kind === "track" ? (body.rating ?? "TP") : body.rating,
    rights_confirmed: true,
    licence_version: CREATOR_LICENCE_VERSION,
    licence_accepted_at: new Date().toISOString(),
    sacem_member: body.sacem?.member ?? false,
    sacem_ipi: body.sacem?.member ? body.sacem.ipi?.replace(/\s/g, "") : null,
    iswc: body.sacem?.iswc || null,
    film_sync_allowed: body.kind === "track" && body.filmSync?.allowed === true,
    metadata: body.meta && typeof body.meta === "object" ? Object.fromEntries(Object.entries(body.meta).filter(([k, v]) => typeof v === "string" && k.length < 40).slice(0, 30).map(([k, v]) => [k, String(v).slice(0, 2000)])) : {},
    film_sync_composer_bps: body.kind === "track" && body.filmSync?.allowed ? body.filmSync.composerBps : null,
  }).select("id").single();
  if (error) return NextResponse.json({ errors: ["Could not save the upload."] }, { status: 500 });
  // The id lets the form send the audio and cover art to R2 (/api/uploads/media).
  return NextResponse.json({ ok: true, status: "pending", id: row?.id });
}
