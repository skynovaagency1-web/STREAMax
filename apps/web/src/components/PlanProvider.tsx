"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { NO_ENTITLEMENTS, type Entitlements } from "@davimax/core/access";
import type { PlanId } from "@davimax/core/types";
import { DEMO_COOKIE, parseDemo, serializeDemo } from "@/lib/demo";

/**
 * Viewer plan state, shared by Davimaxx Music and Davimaxx TV (one account).
 * - live mode: comes from the server (profile set by Stripe webhooks).
 * - demo mode: kept in a cookie so the server applies the same access rules.
 * The browser never decides access on its own: pages re-render on the server after a change.
 */
interface PlanState {
  mode: "live" | "demo";
  plan: PlanId;
  musicPremium: boolean;
  signedIn: boolean;
  billing: boolean;
  setPlan: (p: PlanId) => void;
  setMusicPremium: (on: boolean) => void;
}

const PlanContext = createContext<PlanState>({
  mode: "demo",
  plan: "free",
  musicPremium: false,
  signedIn: false,
  billing: false,
  setPlan: () => {},
  setMusicPremium: () => {},
});

function readCookie(): Entitlements {
  const m = document.cookie.match(new RegExp(`(?:^|; )${DEMO_COOKIE}=([^;]*)`));
  return parseDemo(m?.[1]);
}

export function writeDemoCookie(e: Entitlements) {
  document.cookie = `${DEMO_COOKIE}=${serializeDemo(e)}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
}

export function PlanProvider({
  children,
  live,
  billing,
  initial,
  signedIn,
}: {
  children: React.ReactNode;
  live: boolean;
  billing: boolean;
  initial: Entitlements;
  signedIn: boolean;
}) {
  const router = useRouter();
  const [demo, setDemo] = useState<Entitlements>(live ? NO_ENTITLEMENTS : initial);

  useEffect(() => {
    if (!live) setDemo(readCookie());
  }, [live]);

  function update(next: Entitlements) {
    if (live) return;
    setDemo(next);
    writeDemoCookie(next);
    router.refresh();
  }

  const current = live ? initial : demo;
  return (
    <PlanContext.Provider
      value={{
        mode: live ? "live" : "demo",
        plan: current.tvPlan,
        musicPremium: current.musicPremium,
        signedIn,
        billing,
        setPlan: (p) => update({ ...readCookie(), tvPlan: p }),
        setMusicPremium: (on) => update({ ...readCookie(), musicPremium: on }),
      }}
    >
      {children}
    </PlanContext.Provider>
  );
}

export const usePlan = () => useContext(PlanContext);
