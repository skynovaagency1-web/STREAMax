import type { Metadata } from "next";
import { MUSIC_PREMIUM, formatPrice } from "@davimax/core";
import { MusicPremiumAction } from "@/components/music/MusicPremiumAction";

export const metadata: Metadata = { title: "Music Premium" };

export default function MusicPremiumPage() {
  return (
    <div className="mx-auto max-w-[900px] px-4 pt-14 text-center sm:px-8">
      <p className="text-sm font-semibold tracking-wide text-amber uppercase">Davimax Music</p>
      <h1 className="font-display mt-2 text-4xl font-extrabold sm:text-5xl">{MUSIC_PREMIUM.name}</h1>
      <p className="mt-3 text-mist">
        <span className="font-display text-3xl font-bold text-white">{formatPrice(MUSIC_PREMIUM.priceMonthlyCents)}</span> / month · cancel anytime
      </p>
      <ul className="glass mx-auto mt-8 max-w-md space-y-3 rounded-[2rem] p-7 text-left">
        {MUSIC_PREMIUM.highlights.map((h) => (
          <li key={h} className="flex gap-2">
            <svg viewBox="0 0 24 24" className="mt-0.5 h-4 w-4 shrink-0 text-amber" fill="none" stroke="currentColor" strokeWidth="3"><path d="m5 12 5 5 9-10" /></svg>
            {h}
          </li>
        ))}
      </ul>
      <div className="mt-8"><MusicPremiumAction /></div>
      <p className="mt-6 text-xs text-mist/70">One Davimax account for Music and TV. 70% of what your plan pays toward music goes to the artists.</p>
    </div>
  );
}
