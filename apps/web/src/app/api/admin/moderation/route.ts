import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { isModerator } from "@/lib/moderation";
import { publishMusicSubmission, unpublishMusicSubmission } from "@/lib/musicPublish";

/** Moderators approve or reject submissions, and close reports and takedown notices. */
export async function POST(request: NextRequest) {
  if (!(await isModerator())) return NextResponse.json({ error: "Not allowed" }, { status: 403 });
  const form = await request.formData();
  const table = String(form.get("table"));
  const id = String(form.get("id"));
  const status = String(form.get("status"));
  const allowed: Record<string, string[]> = {
    submissions: ["approved", "rejected"],
    reports: ["resolved", "dismissed"],
    takedown_requests: ["removed", "rejected"],
  };
  if (!allowed[table]?.includes(status) || !id) return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  await createSupabaseAdmin().from(table).update({ status, reviewed_at: new Date().toISOString() }).eq("id", id);
  // Approved music goes live on Davimaxx Music (release, tracks, payout owner, film link); rejected comes off.
  if (table === "submissions") {
    if (status === "approved") await publishMusicSubmission(id).catch(() => null);
    else await unpublishMusicSubmission(id).catch(() => null);
  }
  return NextResponse.redirect(new URL("/admin/moderation", request.nextUrl.origin), 303);
}
