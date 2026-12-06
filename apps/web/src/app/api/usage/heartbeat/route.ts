import { NextResponse, type NextRequest } from "next/server";
import { authEnabled } from "@/lib/env";
import { createSupabaseServer } from "@/lib/supabase/server";

/**
 * Listen/watch-time heartbeat, sent every 30 s of real playback:
 *   { content_type: "music_track" | "video", content_id, seconds_consumed: 30 }
 * Stored per signed-in user (record_usage limits it to one beat every 25 s), then settled
 * monthly with usage_settlement() to share 70% of the pool with creators.
 */
export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as { content_type?: unknown; content_id?: unknown; seconds_consumed?: unknown } | null;
  const type = body?.content_type;
  const id = body?.content_id;
  const seconds = Number(body?.seconds_consumed);
  if ((type !== "music_track" && type !== "video") || typeof id !== "string" || !/^[\w:.-]{1,120}$/.test(id) || !Number.isFinite(seconds) || seconds <= 0 || seconds > 60) {
    return NextResponse.json({ ok: false, error: "Invalid heartbeat" }, { status: 400 });
  }
  // Demo mode (no Supabase): accepted and dropped.
  if (!authEnabled) return NextResponse.json({ ok: true, recorded: false, demo: true });

  const supabase = await createSupabaseServer();
  const { data, error } = await supabase.rpc("record_usage", { p_content_type: type, p_content_id: id, p_seconds: Math.round(seconds) });
  if (error) return NextResponse.json({ ok: false }, { status: 500 });
  // false = signed out, or a beat arrived too soon after the last one.
  return NextResponse.json({ ok: true, recorded: data === true });
}
