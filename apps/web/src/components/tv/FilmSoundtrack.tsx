"use client";

import Link from "next/link";
import { formatDuration } from "@davimax/core/format";
import type { PlayableTrack } from "@/lib/music";
import { useMusic } from "@/components/music/MusicProvider";
import { musicLink } from "@/lib/links";

/**
 * "Soundtrack & featured music" on a film or series page. A click plays the track in the
 * mini-player at the bottom of the page; it keeps playing on Davimaxx Music and pauses when the film starts.
 */
export function FilmSoundtrack({ tracks, note, heading }: { tracks: PlayableTrack[]; note: string; heading: string }) {
  const m = useMusic();
  const total = tracks.reduce((n, t) => n + t.durationSec, 0);
  return (
    <section id="soundtrack" className="mx-auto max-w-[1400px] scroll-mt-24 px-4 sm:px-8" aria-labelledby="soundtrack-h">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-white/10 pb-3">
        <div>
          <p className="label">Davimaxx Music</p>
          <h2 id="soundtrack-h" className="font-display mt-1 text-3xl font-semibold">{heading}</h2>
          <p className="mt-1 max-w-xl text-sm text-mist">{note}</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="font-mono text-[11px] text-mist">
            {tracks.length} tracks · {formatDuration(total)}
          </span>
          <button
            onClick={() => m.playList(tracks)}
            className="btn liquid-press inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-on-accent"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden><path d="M8 5v14l11-7z" /></svg>
            Play all
          </button>
        </div>
      </div>
      <ol className="mt-2 grid gap-x-8 md:grid-cols-2">
        {tracks.map((t, i) => {
          const active = m.current?.id === t.id;
          const on = active && m.playing;
          return (
            <li key={t.id} className={`group flex items-center gap-3 border-b border-white/5 py-2.5 ${active ? "text-amber" : ""}`}>
              <span className="w-6 font-mono text-[11px] text-mist tabular-nums">{String(i + 1).padStart(2, "0")}</span>
              {t.src ? (
                <button
                  onClick={() => m.playList(tracks, t.id)}
                  aria-label={on ? `Pause ${t.title}` : `Play ${t.title}`}
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-full ring-1 ring-white/15 group-hover:bg-white/10"
                >
                  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden>
                    <path d={on ? "M6 5h4v14H6zm8 0h4v14h-4z" : "M8 5v14l11-7z"} />
                  </svg>
                </button>
              ) : (
                <Link href={musicLink("/premium")} aria-label="Music Premium only" className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-amber ring-1 ring-amber/30">
                  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
                </Link>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{t.title}</p>
                <Link href={musicLink(`/artist/${t.artistSlug}`)} className="block truncate text-xs text-mist hover:text-white">
                  {t.artistName}
                </Link>
              </div>
              <span className="text-xs text-mist tabular-nums">{formatDuration(t.durationSec)}</span>
            </li>
          );
        })}
      </ol>
      <p className="mt-3 text-xs text-mist">
        <Link href={musicLink("/soundtracks")} className="underline hover:text-white">All film soundtracks on Davimaxx Music</Link>
      </p>
    </section>
  );
}
