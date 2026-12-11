import Link from "next/link";
import type { Metadata } from "next";
import { PLAYLISTS } from "@davimax/core";
import { Cover } from "@/components/music/Cover";

export const metadata: Metadata = { title: "Playlists", description: "Playlists from the Davimaxx Music team." };

export default function PlaylistsPage() {
  return (
    <div className="mx-auto max-w-[1400px] px-4 pt-10 sm:px-8">
      <p className="label">Davimaxx Music</p>
      <h1 className="font-display mt-1 text-4xl font-semibold sm:text-5xl">Playlists</h1>
      <p className="mt-2 text-mist">Picked by the Davimaxx team. Your own playlists live in <Link href="/music/library" className="underline">your library</Link>.</p>
      <div className="mt-8 grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-5">
        {PLAYLISTS.map((p) => (
          <Link key={p.id} href={`/music/playlist/${p.slug}`} className="group">
            <Cover from={p.from} to={p.to} label={p.name} className="aspect-square rounded-card shadow-[0_24px_40px_-24px_rgb(60_42_33/0.6)] transition group-hover:-translate-y-1" />
            <p className="mt-2 line-clamp-2 text-xs text-mist">{p.description}</p>
            <p className="mt-0.5 font-mono text-[10px] text-mist/80">{p.trackIds.length} tracks</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
