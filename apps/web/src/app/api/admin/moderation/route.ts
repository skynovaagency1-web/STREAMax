import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { isModerator } from "@/lib/moderation";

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
  return NextResponse.redirect(new URL("/admin/moderation", request.nextUrl.origin), 303);
}
