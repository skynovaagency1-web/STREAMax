import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { getAlbum, getArtist, tracksByAlbum } from "@davimax/core";
import { getEntitlements } from "@/lib/entitlements";
import { toPlayable } from "@/lib/music";
import { Cover } from "@/components/music/Cover";
import { PlayButton } from "@/components/music/PlayButton";
import { TrackList } from "@/components/music/TrackList";
import { ReportButton } from "@/components/ReportButton";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const a = getAlbum((await params).slug);
  return a ? { title: a.title } : {};
}

export default async function AlbumPage({ params }: { params: Promise<{ slug: string }> }) {
  const album = getAlbum((await params).slug);
  if (!album) notFound();
  const artist = getArtist(album.artistId)!;
  const tracks = toPlayable(tracksByAlbum(album.id), await getEntitlements());
  const minutes = Math.round(tracks.reduce((s, t) => s + t.durationSec, 0) / 60);

  return (
    <div className="mx-auto max-w-[1100px] space-y-8 px-4 pt-10 sm:px-8">
      <section className="flex flex-col gap-6 md:flex-row md:items-end">
        <Cover from={album.from} to={album.to} className="aspect-square w-56 shrink-0 rounded-card shadow-2xl" />
        <div>
          <p className="label">Album</p>
          <h1 className="font-display mt-1 text-4xl font-semibold sm:text-5xl">{album.title}</h1>
          <p className="mt-2 text-sm text-mist">
            <Link href={`/music/artist/${artist.slug}`} className="text-white hover:underline">{artist.name}</Link> · {album.year} · {tracks.length} tracks · {minutes} min
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-4"><PlayButton tracks={tracks} /><ReportButton itemType="album" itemId={album.id} /></div>
        </div>
      </section>
      <TrackList tracks={tracks} showAlbum={false} />
      {artist.credit && <p className="text-xs text-mist/70">{artist.credit}</p>}
    </div>
  );
}
