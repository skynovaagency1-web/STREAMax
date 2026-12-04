import type { Metadata } from "next";
import Link from "next/link";
import { searchMusic } from "@davimax/core";
import { getEntitlements } from "@/lib/entitlements";
import { toPlayable } from "@/lib/music";
import { Cover } from "@/components/music/Cover";
import { TrackList } from "@/components/music/TrackList";

export const metadata: Metadata = { title: "Search" };

export default async function MusicSearch({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = (await searchParams).q ?? "";
  const { artists, tracks } = searchMusic(q);
  const playable = toPlayable(tracks, await getEntitlements());
  return (
    <div className="mx-auto max-w-[1100px] px-4 pt-10 sm:px-8">
      <form className="glass flex items-center gap-3 rounded-full px-5 py-3">
        <svg viewBox="0 0 24 24" className="h-5 w-5 text-mist" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
        <input name="q" defaultValue={q} autoFocus placeholder="Artists, songs, genres" aria-label="Search music" className="flex-1 bg-transparent outline-none placeholder:text-mist/60" />
      </form>
      {q && (
        <div className="mt-8 space-y-8">
          {artists.length > 0 && (
            <div className="flex flex-wrap gap-4">
              {artists.map((a) => (
                <Link key={a.id} href={`/music/artist/${a.slug}`} className="glass flex items-center gap-3 rounded-full py-2 pr-5 pl-2">
                  <Cover from={a.from} to={a.to} image={a.image} className="h-12 w-12 rounded-full" />
                  <span className="font-semibold">{a.name}</span>
                </Link>
              ))}
            </div>
          )}
          {playable.length > 0 ? <TrackList tracks={playable} /> : artists.length === 0 && <p className="text-mist">Nothing found for “{q}”.</p>}
        </div>
      )}
    </div>
  );
}
