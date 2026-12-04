import { NO_ENTITLEMENTS, type Entitlements, type Purchase } from "@davimax/core/access";
import type { PlanId } from "@davimax/core/types";

/**
 * Demo mode (no Supabase keys): what the visitor "paid for" is kept in a cookie so the
 * server can make the same access decisions it makes for real accounts.
 */
export const DEMO_COOKIE = "davimax_demo";

const PLAN_IDS: PlanId[] = ["free", "standard", "premium"];

export function parseDemo(raw: string | undefined | null): Entitlements {
  if (!raw) return NO_ENTITLEMENTS;
  try {
    const v = JSON.parse(decodeURIComponent(raw));
    const purchases: Purchase[] = Array.isArray(v.purchases)
      ? v.purchases
          .filter((p: Purchase) => typeof p?.titleId === "string" && (p.kind === "rent" || p.kind === "buy") && typeof p.at === "string")
          .slice(-50)
      : [];
    return {
      tvPlan: PLAN_IDS.includes(v.tvPlan) ? v.tvPlan : "free",
      musicPremium: v.musicPremium === true,
      purchases,
    };
  } catch {
    return NO_ENTITLEMENTS;
  }
}

export function serializeDemo(e: Entitlements): string {
  return encodeURIComponent(JSON.stringify(e));
}
