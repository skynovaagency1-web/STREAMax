import { NextResponse, type NextRequest } from "next/server";
import { isReportReason } from "@davimax/core";
import { authEnabled } from "@/lib/env";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { getViewer } from "@/lib/viewer";

/** Report button: puts the item in the moderation queue. Anyone can report, signed in or not. */
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const itemType = body?.itemType;
  const itemId = typeof body?.itemId === "string" ? body.itemId.slice(0, 120) : "";
  const details = typeof body?.details === "string" ? body.details.slice(0, 2000) : "";
  if (!["title", "track", "album", "artist"].includes(itemType) || !itemId || !isReportReason(body?.reason)) {
    return NextResponse.json({ error: "Invalid report" }, { status: 400 });
  }
  if (!authEnabled) return NextResponse.json({ ok: true, demo: true });

  const viewer = await getViewer();
  const { error } = await createSupabaseAdmin()
    .from("reports")
    .insert({ item_type: itemType, item_id: itemId, reason: body.reason, details, reporter_id: viewer?.id ?? null });
  if (error) return NextResponse.json({ error: "Could not save the report" }, { status: 500 });
  return NextResponse.json({ ok: true });
}
