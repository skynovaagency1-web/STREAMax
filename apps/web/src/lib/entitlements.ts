import "server-only";
import { cookies } from "next/headers";
import { NO_ENTITLEMENTS, type Entitlements, type Purchase } from "@davimax/core";
import { authEnabled } from "./env";
import { DEMO_COOKIE, parseDemo } from "./demo";
import { createSupabaseServer } from "./supabase/server";
import { getViewer } from "./viewer";

/**
 * What the current visitor may play, decided on the server.
 * Live mode: from the profile (set by Stripe webhooks) and the purchases table.
 * Demo mode: from the demo cookie.
 */
export async function getEntitlements(): Promise<Entitlements> {
  if (!authEnabled) {
    const store = await cookies();
    return parseDemo(store.get(DEMO_COOKIE)?.value);
  }
  const viewer = await getViewer();
  if (!viewer) return NO_ENTITLEMENTS;
  const supabase = await createSupabaseServer();
  const { data } = await supabase.from("purchases").select("title_id, kind, created_at").eq("user_id", viewer.id);
  const purchases: Purchase[] = (data ?? []).map((r) => ({ titleId: r.title_id, kind: r.kind, at: r.created_at }));
  return { tvPlan: viewer.plan, musicPremium: viewer.musicPremium, purchases };
}
