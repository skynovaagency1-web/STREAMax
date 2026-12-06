import type { Metadata } from "next";
import { TITLES, getPlan, getTitleBySlug, publicTitle, ratingAllowed, ratingInfo, rentalExpiresAt } from "@davimax/core";
import { getEntitlements } from "@/lib/entitlements";
import { getParental } from "@/lib/parental";
import { getViewer } from "@/lib/viewer";
import { MyTvView, type Owned } from "@/components/tv/MyTvView";

export const metadata: Metadata = { title: "My TV" };

/** The viewer's personal space: continue watching, My list, rentals and purchases, likes, settings. */
export default async function MyTvPage() {
  const [ent, viewer, parental] = await Promise.all([getEntitlements(), getViewer(), getParental()]);
  const titles = TITLES.filter((t) => ratingAllowed(t.rating, parental.limit)).map(publicTitle);
  const now = Date.now();
  const owned: Owned[] = ent.purchases
    .map((p) => {
      const t = TITLES.find((x) => x.id === p.titleId) ?? getTitleBySlug(p.titleId);
      const exp = rentalExpiresAt(p);
      return t ? { titleId: t.id, kind: p.kind, at: p.at, expiresAt: exp?.toISOString() ?? null, expired: exp !== null && exp.getTime() < now } : null;
    })
    .filter((x): x is Owned => x !== null)
    .sort((a, b) => b.at.localeCompare(a.at));
  const plan = getPlan(ent.tvPlan);

  return (
    <MyTvView
      titles={titles}
      owned={owned}
      email={viewer?.email ?? null}
      plan={{ id: plan.id, name: plan.name, ads: plan.ads, maxQuality: plan.maxQuality, screens: plan.screens, profiles: plan.profiles }}
      parentalLimit={parental.limit ? ratingInfo(parental.limit).label : null}
    />
  );
}
