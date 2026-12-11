import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { albumsByArtist, getArtist, tracksByArtist } from "@davimax/core";
import { getEntitlements } from "@/lib/entitlements";
import { toPlayable } from "@/lib/music";
import { Cover } from "@/components/music/Cover";
import { PlayButton } from "@/components/music/PlayButton";
import { TrackList } from "@/components/music/TrackList";
import { FollowButton } from "@/components/music/FollowButton";
import { TipButton } from "@/components/music/TipButton";
import { ReportButton } from "@/components/ReportButton";
import { ArtistStage } from "@/components/music/ArtistStage";
import { uploadedArtist } from "@/lib/uploadedMusic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const slug = (await params).slug;
  const a = getArtist(slug);
  if (a) return { title: a.name, description: a.bio };
  const up = await uploadedArtist(slug);
  return up[0] ? { title: up[0].artistName } : {};
}

export default async function ArtistPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ tipped?: string }>;
}) {
  const slug = (await params).slug;
  const artist = getArtist(slug);
  if (!artist) {
    const releases = await uploadedArtist(slug);
    if (!releases.length) notFound();
    return <UploadedArtistView releases={releases} />;
  }
  const tipped = Number((await searchParams).tipped) || undefined;
  const tracks = toPlayable(tracksByArtist(artist.id), await getEntitlements());

  return (
    <div className="mx-auto max-w-[1400px] space-y-10 px-4 pt-10 sm:px-8">
      <ArtistStage
        artistId={artist.id}
        name={artist.name}
        verified={artist.verified}
        genres={artist.genres}
        image={artist.image}
        from={artist.from}
        to={artist.to}
        tracks={tracks}
      />

      <div id="support" className="flex scroll-mt-28 flex-wrap items-center gap-3">
        <span className="contents md:hidden">
          <PlayButton tracks={tracks} />
          <FollowButton artistId={artist.id} />
        </span>
        <ReportButton itemType="artist" itemId={artist.id} />
        <div className="ml-auto"><TipButton artist={artist} tipped={tipped} /></div>
      </div>

      <section className="grid gap-10 lg:grid-cols-[1.5fr_1fr]">
        <div id="popular" className="scroll-mt-28">
          <h2 className="font-display text-xl font-bold">Popular</h2>
          <div className="mt-3"><TrackList tracks={tracks} /></div>
        </div>
        <aside className="space-y-6">
          <div className="glass rounded-card p-6 md:hidden">
            <h2 className="font-display text-lg font-bold">About</h2>
            <p className="mt-2 text-sm text-mist">{artist.bio}</p>
            {artist.credit && <p className="mt-3 text-xs text-mist/70">{artist.credit}</p>}
          </div>
          <div id="albums" className="scroll-mt-28">
            <h2 className="font-display text-lg font-bold">Albums</h2>
            <div className="mt-3 grid grid-cols-2 gap-3">
              {albumsByArtist(artist.id).map((a) => (
                <Link key={a.id} href={`/music/album/${a.slug}`}>
                  <Cover from={a.from} to={a.to} label={a.title} className="aspect-square rounded-2xl" />
                </Link>
              ))}
            </div>
          </div>
        </aside>
      </section>
    </div>
  );
}

/** An artist known only through their approved uploads (no catalogue profile yet). */
function UploadedArtistView({ releases }: { releases: Awaited<ReturnType<typeof uploadedArtist>> }) {
  const tracks = releases.flatMap((r) => r.tracks);
  const name = releases[0].artistName;
  return (
    <div className="mx-auto max-w-[1100px] space-y-8 px-4 pt-10 sm:px-8">
      <section>
        <p className="label">Davimaxx artist</p>
        <h1 className="font-display mt-1 text-4xl font-semibold sm:text-6xl">{name}</h1>
        <p className="mt-2 text-sm text-mist">{releases.length} {releases.length === 1 ? "release" : "releases"} · {tracks.length} {tracks.length === 1 ? "track" : "tracks"}</p>
        <div className="mt-5"><PlayButton tracks={tracks} /></div>
      </section>
      <TrackList tracks={tracks} />
      <section>
        <h2 className="font-display text-2xl font-semibold">Releases</h2>
        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {releases.map((r) => (
            <Link key={r.id} href={`/music/album/${r.slug}`} className="group">
              <Cover from={r.from} to={r.to} image={r.cover} className="aspect-square rounded-card" />
              <p className="mt-2 truncate text-sm font-medium group-hover:underline">{r.title}</p>
              <p className="text-xs text-mist">{r.year}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
