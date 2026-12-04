import { NextResponse, type NextRequest } from "next/server";
import { validateTakedown, type TakedownNotice } from "@davimax/core";
import { authEnabled } from "@/lib/env";
import { createSupabaseAdmin } from "@/lib/supabase/server";

/** Takedown notice (LCEN / DSA notice and action). Saved for the moderation team. */
export async function POST(request: NextRequest) {
  const form = await request.formData();
  const notice: TakedownNotice = {
    name: String(form.get("name") ?? "").slice(0, 200),
    email: String(form.get("email") ?? "").slice(0, 200),
    contentUrl: String(form.get("contentUrl") ?? "").slice(0, 500),
    work: String(form.get("work") ?? "").slice(0, 1000),
    reason: String(form.get("reason") ?? "").slice(0, 5000),
    goodFaith: form.get("goodFaith") === "on",
    accurate: form.get("accurate") === "on",
  };
  const back = new URL("/legal/takedown", request.nextUrl.origin);
  const errors = validateTakedown(notice);
  if (errors.length) {
    back.searchParams.set("error", errors[0]);
    return NextResponse.redirect(back, 303);
  }
  if (authEnabled) {
    const { error } = await createSupabaseAdmin().from("takedown_requests").insert({
      claimant_name: notice.name,
      claimant_email: notice.email,
      content_url: notice.contentUrl,
      work: notice.work,
      reason: notice.reason,
    });
    if (error) {
      back.searchParams.set("error", "Could not save your notice. Please email us instead.");
      return NextResponse.redirect(back, 303);
    }
  }
  back.searchParams.set("sent", "1");
  return NextResponse.redirect(back, 303);
}
