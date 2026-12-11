import { canWatch } from "./plans";
import type { PlanId, Title } from "./types";
import type { Track } from "./music";

/** Hours a rental stays playable after purchase. */
export const RENTAL_HOURS = 48;

export interface Purchase {
  titleId: string;
  kind: "rent" | "buy";
  /** ISO time the purchase was made. */
  at: string;
}

/** Everything a viewer has paid for, on one shared Davimaxx account. */
export interface Entitlements {
  tvPlan: PlanId;
  musicPremium: boolean;
  purchases: Purchase[];
}

export const NO_ENTITLEMENTS: Entitlements = { tvPlan: "free", musicPremium: false, purchases: [] };

export function rentalExpiresAt(p: Purchase): Date | null {
  if (p.kind === "buy") return null;
  return new Date(new Date(p.at).getTime() + RENTAL_HOURS * 3600_000);
}

/** The purchase that currently unlocks a title, if any. */
export function activePurchase(e: Entitlements, titleId: string, now = new Date()): Purchase | undefined {
  return e.purchases.find((p) => {
    if (p.titleId !== titleId) return false;
    const exp = rentalExpiresAt(p);
    return exp === null || exp > now;
  });
}

export type AccessReason = "plan" | "purchase" | "locked";

/** Server-side check: may this viewer play this title? */
export function titleAccess(e: Entitlements, title: Title, now = new Date()): AccessReason {
  if (canWatch(e.tvPlan, title.minPlan)) return "plan";
  if (title.ppv && activePurchase(e, title.id, now)) return "purchase";
  return "locked";
}

/** Server-side check: may this listener play this track? */
export function trackAccess(e: Entitlements, track: Track): boolean {
  return !track.premium || e.musicPremium;
}
