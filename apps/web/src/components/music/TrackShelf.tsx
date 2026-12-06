"use client";

import Link from "next/link";
import type { PlayableTrack } from "@/lib/music";
import { useMusic } from "./MusicProvider";
import { Cover } from "./Cover";

/** A horizontal shelf of square (1:1) track cards. Tapping a card plays the shelf from that track. */
export function TrackShelf({ title, eyebrow, tracks, href }: { title: string; eyebrow?: string; tracks: PlayableTrack[]; href?: string }) {
  const m = useMusic();
  if (!tracks.length) return null;
  return (
    <section>
      <div className="flex items-end justify-between gap-3">
        <div>
          {eyebrow && <p className="label">{eyebrow}</p>}
          <h2 className="font-display text-2xl font-semibold sm:text-3xl">{title}</h2>
        </div>
        {href && <Link href={href} className="text-sm whitespace-nowrap text-mist underline-offset-4 hover:text-white hover:underline">See all</Link>}
      </div>
      <ul className="no-scrollbar -mx-4 mt-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 sm:-mx-8 sm:px-8">
        {tracks.map((t) => {
          const on = m.current?.id === t.id && m.playing;
          return (
            <li key={t.id} className="w-40 shrink-0 snap-start sm:w-48">
              <button
                onClick={() => (t.src ? m.playList(tracks, t.id) : undefined)}
                disabled={!t.src}
                aria-label={on ? `Pause ${t.title}` : `Play ${t.title}`}
                className="group relative block w-full text-left disabled:cursor-not-allowed"
              >
                <Cover from={t.from} to={t.to} image={t.image} className="aspect-square w-full rounded-card shadow-[0_24px_40px_-24px_rgb(60_42_33/0.6)] transition group-hover:-translate-y-1" />
                <span
                  className={`absolute right-2.5 bottom-2.5 grid h-11 w-11 place-items-center rounded-full bg-[#f2e6d8] text-[#221b17] shadow-lg transition ${on ? "opacity-100" : "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"}`}
                  aria-hidden
                >
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor"><path d={on ? "M6 5h4v14H6zm8 0h4v14h-4z" : "M8 5v14l11-7z"} /></svg>
                </span>
                {!t.src && <span className="absolute top-2.5 left-2.5 rounded bg-amber/90 px-1.5 py-0.5 text-[10px] font-semibold text-on-accent uppercase">Premium</span>}
              </button>
              <p className={`mt-2 truncate text-sm font-medium ${m.current?.id === t.id ? "text-amber" : ""}`}>{t.title}</p>
              <Link href={`/music/artist/${t.artistSlug}`} className="block truncate text-xs text-mist hover:text-white">{t.artistName}</Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
