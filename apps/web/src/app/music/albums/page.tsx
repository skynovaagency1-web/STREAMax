import Link from "next/link";
import type { Metadata } from "next";
import { ALBUMS, getArtist } from "@davimax/core";
import { Cover } from "@/components/music/Cover";

export const metadata: Metadata = { title: "Albums", description: "Every album on Davimaxx Music." };

export default function AlbumsPage() {
  const albums = [...ALBUMS].sort((a, b) => b.year - a.year);
  return (
    <div className="mx-auto max-w-[1400px] px-4 pt-10 sm:px-8">
      <p className="label">Davimaxx Music</p>
      <h1 className="font-display mt-1 text-4xl font-semibold sm:text-5xl">Albums</h1>
      <p className="mt-2 text-mist">{albums.length} albums and recordings, newest first.</p>
      <div className="mt-8 grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-5">
        {albums.map((a) => {
          const artist = getArtist(a.artistId);
          return (
            <Link key={a.id} href={`/music/album/${a.slug}`} className="group">
              <Cover from={a.from} to={a.to} image={artist?.image} className="aspect-square rounded-card shadow-[0_24px_40px_-24px_rgb(60_42_33/0.6)] transition group-hover:-translate-y-1" />
              <p className="mt-2 truncate text-sm font-medium">{a.title}</p>
              <p className="truncate text-xs text-mist">{artist?.name} · {a.year}</p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
