"use client";

import Link from "next/link";
import type { PlayableTrack } from "@/lib/music";
import { productHome } from "@/lib/links";
import { Cover } from "./Cover";
import { PlayButton } from "./PlayButton";
import { useMusic } from "./MusicProvider";

/**
 * "Tonight · Your track": the Music twin of the TV home's featured film.
 * A film score with Play, Save, year, composer and a link back to the films it belongs to.
 */
export function ScoreSpotlight({
  name, description, tracks, image, from, to, composer, year, playlistHref, watchHref, kind = "Film score · Playlist", yearLabel = "Written",
}: {
  name: string; description: string; tracks: PlayableTrack[]; image?: string; from: string; to: string;
  composer: string; year: string; playlistHref: string;
  /** The film this score belongs to, on Davimaxx TV. */
  watchHref?: string; kind?: string; yearLabel?: string;
}) {
  const m = useMusic();
  const saved = tracks.length > 0 && tracks.every((t) => m.isLiked(t.id));
  const films = watchHref ?? productHome("tv").replace(/\/$/, "") + "/browse/classics";
  return (
    <section>
      <p className="label">Davimaxx Music · Tonight</p>
      <h2 className="font-display mt-1 text-3xl font-semibold sm:text-4xl">Your track: sound &amp; score.</h2>
      <div className="mt-6 grid gap-6 lg:grid-cols-[360px_minmax(0,1fr)] lg:items-end">
        <div className="glass order-2 rounded-[28px] p-6 lg:order-1">
          <p className="font-mono text-[10px] tracking-[0.2em] uppercase opacity-75">{kind}</p>
          <h3 className="font-display mt-2 text-3xl leading-tight font-semibold">{name}</h3>
          <p className="mt-3 text-sm leading-relaxed opacity-85">{description}</p>
          <dl className="mt-5 grid grid-cols-3 gap-3 border-t border-white/15 pt-4">
            {[
              [yearLabel, year],
              ["Composer", composer],
              ["Tracks", String(tracks.length)],
            ].map(([a, b]) => (
              <div key={a} className="min-w-0">
                <dt className="font-mono text-[9px] tracking-[0.18em] uppercase opacity-70">{a}</dt>
                <dd className="mt-1 truncate text-sm">{b}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <PlayButton tracks={tracks} />
            <a href={films} className="glass liquid-press inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold">
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m10 9 5 3-5 3Z" /></svg>
              {watchHref ? "Watch film" : "Watch the films"}
            </a>
            <button
              onClick={() => tracks.forEach((t) => m.like(t.id, !saved))}
              aria-pressed={saved}
              className="liquid liquid-press rounded-full px-5 py-3 text-sm font-semibold"
            >
              {saved ? "Saved" : "Save"}
            </button>
          </div>
          <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs">
            <Link href={playlistHref} className="underline underline-offset-4 opacity-80">{watchHref ? "All film scores" : "Open playlist"}</Link>
          </div>
        </div>
        <Link href={playlistHref} className="group relative order-1 block overflow-hidden rounded-[28px] lg:order-2">
          <Cover from={from} to={to} image={image} className="aspect-[16/9] w-full transition duration-700 group-hover:scale-[1.03]" />
          <span className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
          <span className="font-display absolute bottom-5 left-6 text-2xl text-[#f4ebe1] sm:text-4xl">{name}</span>
        </Link>
      </div>
    </section>
  );
}
