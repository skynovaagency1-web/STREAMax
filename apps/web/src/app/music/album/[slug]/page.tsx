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
import { uploadedRelease } from "@/lib/uploadedMusic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const slug = (await params).slug;
  const a = getAlbum(slug) ?? (await uploadedRelease(slug));
  return a ? { title: a.title } : {};
}

export default async function AlbumPage({ params }: { params: Promise<{ slug: string }> }) {
  const slug = (await params).slug;
  const album = getAlbum(slug);
  if (!album) {
    const r = await uploadedRelease(slug);
    if (!r) notFound();
    return <UploadedReleaseView r={r} />;
  }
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

/** A release uploaded by a Davimaxx artist and approved by moderation. */
function UploadedReleaseView({ r }: { r: NonNullable<Awaited<ReturnType<typeof uploadedRelease>>> }) {
  const minutes = Math.round(r.tracks.reduce((s, t) => s + t.durationSec, 0) / 60);
  const kind = { single: "Single", ep: "EP", album: "Album", soundtrack: "Soundtrack" }[r.releaseType] ?? "Release";
  return (
    <div className="mx-auto max-w-[1100px] space-y-8 px-4 pt-10 sm:px-8">
      <section className="flex flex-col gap-6 md:flex-row md:items-end">
        <Cover from={r.from} to={r.to} image={r.cover} className="aspect-square w-56 shrink-0 rounded-card shadow-2xl" />
        <div>
          <p className="label">{kind}{r.genre ? ` · ${r.genre}` : ""}</p>
          <h1 className="font-display mt-1 text-4xl font-semibold sm:text-5xl">{r.title}</h1>
          <p className="mt-2 text-sm text-mist">
            <Link href={`/music/artist/${r.artistSlug}`} className="text-white hover:underline">{r.artistName}</Link> · {r.year} · {r.tracks.length} {r.tracks.length === 1 ? "track" : "tracks"}{minutes ? ` · ${minutes} min` : ""}
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-4"><PlayButton tracks={r.tracks} /><ReportButton itemType="album" itemId={r.id} /></div>
        </div>
      </section>
      <TrackList tracks={r.tracks} showAlbum={false} />
    </div>
  );
}
