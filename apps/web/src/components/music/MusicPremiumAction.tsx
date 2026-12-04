"use client";

import { usePlan } from "../PlanProvider";

export function MusicPremiumAction() {
  const { mode, billing, musicPremium, setMusicPremium } = usePlan();
  const btn = "btn brand-gradient rounded-full px-7 py-3 font-semibold text-on-accent";
  if (mode === "demo") {
    return (
      <div>
        <button onClick={() => setMusicPremium(!musicPremium)} className={btn}>
          {musicPremium ? "Switch back to free (demo)" : "Try Premium (demo)"}
        </button>
        <p className="mt-2 text-xs text-mist/70">Demo mode: no payment, Premium switches on instantly.</p>
      </div>
    );
  }
  if (musicPremium) return <p className="text-sm text-mist">You have Music Premium. Manage it from your account.</p>;
  return (
    <form action="/api/checkout" method="post">
      <input type="hidden" name="plan" value="music-premium" />
      <button disabled={!billing} className={`${btn} disabled:opacity-40`}>Get Music Premium</button>
    </form>
  );
}
