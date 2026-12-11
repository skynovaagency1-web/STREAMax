"use client";

import Link from "next/link";
import type { PlayableTrack } from "@/lib/music";
import { usePlan } from "../PlanProvider";
import { useMusic } from "./MusicProvider";

/**
 * "Your day" stack after the user's stacked-cards reference: soft rounded cards that
 * overlap like layers, each one a different tone of the Davimaxx sand palette.
 */
export function StackedCards({ pick }: { pick: PlayableTrack }) {
  const m = useMusic();
  const { musicPremium } = usePlan();
  const t = m.current ?? pick;
  const isThis = m.current?.id === t.id;
  const layer = "relative rounded-[30px] p-5 shadow-[0_-12px_30px_-18px_rgb(34_27_23/0.55),0_20px_40px_-26px_rgb(34_27_23/0.6)]";

  return (
    <div className="flex flex-col">
      {/* 1. Library stats, light sand */}
      <div className={`${layer} z-10 bg-[#efe6dc] pb-10 text-[#221b17]`}>
        <p className="font-mono text-[11px] tracking-[0.14em] text-[#534133] uppercase">Your library</p>
        <div className="mt-3 grid grid-cols-3 divide-x divide-[#221b17]/15 text-center">
          <Stat n={m.library.follows.length} label="Following" />
          <Stat n={m.library.liked.length} label="Liked" />
          <Stat n={m.library.playlists.length} label="Playlists" />
        </div>
      </div>

      {/* 2. Continue listening, taupe glass */}
      <div className={`${layer} glass z-20 -mt-6 flex items-center gap-4 pb-10`}>
        <button
          onClick={() => (isThis ? m.toggle() : m.playList([t]))}
          disabled={!t.src}
          aria-label={isThis && m.playing ? "Pause" : `Play ${t.title}`}
          className="liquid liquid-press grid h-14 w-14 shrink-0 place-items-center rounded-full disabled:opacity-40"
        >
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden>
            <path d={isThis && m.playing ? "M7 5h3.5v14H7zm6.5 0H17v14h-3.5z" : "M8.5 5.5v13l10-6.5z"} />
          </svg>
        </button>
        <div className="min-w-0">
          <p className="label">{isThis ? "Now playing" : "Continue listening"}</p>
          <p className="mt-1 truncate font-medium">{t.title}</p>
          <p className="truncate text-sm text-mist">{t.artistName}</p>
        </div>
      </div>

      {/* 3. For artists, clay */}
      <div className={`${layer} z-30 -mt-6 bg-[#534133] pb-10 text-[#f4ebe1]`}>
        <p className="font-mono text-[11px] tracking-[0.14em] text-[#e3d3c1] uppercase">For artists</p>
        <p className="font-display mt-1 text-2xl font-semibold">Upload your music. Keep 70%.</p>
        <Link href="/music/studio" className="mt-3 inline-flex items-center gap-2 text-sm underline underline-offset-4">
          Open Creator Studio
        </Link>
      </div>

      {/* 4. Premium, front card */}
      <Link
        href="/music/premium"
        className={`${layer} liquid-press z-40 -mt-6 flex items-center justify-between bg-[#c9b6a2] text-[#221b17]`}
      >
        <span>
          <span className="font-mono text-[11px] tracking-[0.14em] uppercase">{musicPremium ? "Premium" : "Upgrade"}</span>
          <span className="block font-medium">{musicPremium ? "You have Music Premium" : "Ad-free, offline, full albums"}</span>
        </span>
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
          <path d="M9 6l6 6-6 6" />
        </svg>
      </Link>
    </div>
  );
}

function Stat({ n, label }: { n: number; label: string }) {
  return (
    <div>
      <p className="text-3xl font-light tabular-nums">{n}</p>
      <p className="font-mono text-[10px] tracking-[0.12em] text-[#534133] uppercase">{label}</p>
    </div>
  );
}
