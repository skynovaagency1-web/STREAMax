import { NextResponse, type NextRequest } from "next/server";
import { isAgeRating, isValidPin } from "@davimax/core";
import { authEnabled } from "@/lib/env";
import { PARENTAL_COOKIE, checkPin, getParental, hashPin } from "@/lib/parental";
import { createSupabaseServer } from "@/lib/supabase/server";
import { getViewer } from "@/lib/viewer";

/**
 * Turn parental controls on, change the limit, or turn them off.
 * Changing or removing an existing limit needs the PIN.
 */
export async function POST(request: NextRequest) {
  const form = await request.formData();
  const back = new URL("/account/parental", request.nextUrl.origin);
  const pin = String(form.get("pin") ?? "");
  const limit = String(form.get("limit") ?? "off");
  const current = await getParental();

  if (!isValidPin(pin)) return redirect(back, "badpin");
  if (current.pinHash && !(await checkPin(pin, current.pinHash))) return redirect(back, "wrongpin");

  const next =
    limit === "off" ? { limit: null, pinHash: null } : isAgeRating(limit) ? { limit, pinHash: current.pinHash ?? (await hashPin(pin)) } : null;
  if (!next) return redirect(back, "badlimit");

  const viewer = authEnabled ? await getViewer() : null;
  if (viewer) {
    const supabase = await createSupabaseServer();
    await supabase.from("profiles").update({ parental_max_rating: next.limit, parental_pin_hash: next.pinHash }).eq("id", viewer.id);
    return redirect(back, "saved");
  }
  const res = redirect(back, "saved");
  if (next.limit === null) res.cookies.delete(PARENTAL_COOKIE);
  else
    res.cookies.set(PARENTAL_COOKIE, encodeURIComponent(JSON.stringify(next)), {
      httpOnly: true,
      sameSite: "lax",
      secure: request.nextUrl.protocol === "https:",
      path: "/",
      maxAge: 60 * 60 * 24 * 365 * 2,
    });
  return res;
}

function redirect(url: URL, status: string) {
  url.searchParams.set("parental", status);
  return NextResponse.redirect(url, 303);
}
