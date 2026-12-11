import type { Metadata } from "next";
import { CreatorStudio, isStudioTab } from "@/components/studio/CreatorStudio";

export const metadata: Metadata = { title: "Creator Studio · Films" };
export const dynamic = "force-dynamic";

/** Davimaxx Creator Studio, TV / Film workspace. */
export default async function FilmStudio({ searchParams }: { searchParams: Promise<{ tab?: string; preview?: string; payouts?: string }> }) {
  const sp = await searchParams;
  return <CreatorStudio mode="tv" tab={isStudioTab(sp.tab) ? sp.tab : sp.payouts ? "earnings" : "overview"} preview={sp.preview} payouts={sp.payouts} />;
}
