import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getMusicPlaylist, getTrack } from "@davimax/core";
import { getEntitlements } from "@/lib/entitlements";
import { toPlayable } from "@/lib/music";
import { Cover } from "@/components/music/Cover";
import { PlayButton } from "@/components/music/PlayButton";
import { TrackList } from "@/components/music/TrackList";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = getMusicPlaylist((await params).slug);
  return p ? { title: p.name, description: p.description } : {};
}

export default async function PlaylistPage({ params }: { params: Promise<{ slug: string }> }) {
  const p = getMusicPlaylist((await params).slug);
  if (!p) notFound();
  const tracks = toPlayable(p.trackIds.map((id) => getTrack(id)!), await getEntitlements());
  return (
    <div className="mx-auto max-w-[1100px] space-y-8 px-4 pt-10 sm:px-8">
      <section className="flex flex-col gap-6 md:flex-row md:items-end">
        <Cover from={p.from} to={p.to} label={p.name} className="aspect-square w-56 shrink-0 rounded-[2rem] shadow-2xl" />
        <div>
          <p className="text-xs font-semibold tracking-wide text-amber uppercase">Playlist</p>
          <h1 className="font-display mt-1 text-4xl font-extrabold sm:text-5xl">{p.name}</h1>
          <p className="mt-2 text-sm text-mist">{p.description}</p>
          <div className="mt-5"><PlayButton tracks={tracks} /></div>
        </div>
      </section>
      <TrackList tracks={tracks} />
    </div>
  );
}
