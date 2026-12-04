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
import { ArcHero } from "@/components/music/ArcHero";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const a = getArtist((await params).slug);
  return a ? { title: a.name, description: a.bio } : {};
}

export default async function ArtistPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ tipped?: string }>;
}) {
  const artist = getArtist((await params).slug);
  if (!artist) notFound();
  const tipped = Number((await searchParams).tipped) || undefined;
  const tracks = toPlayable(tracksByArtist(artist.id), await getEntitlements());

  return (
    <div className="mx-auto max-w-[1400px] space-y-10 px-4 pt-10 sm:px-8">
      <ArcHero
        artistId={artist.id}
        name={artist.name}
        verified={artist.verified}
        genres={artist.genres}
        image={artist.image}
        from={artist.from}
        to={artist.to}
        trackCount={tracks.length}
        albumCount={albumsByArtist(artist.id).length}
        tracks={tracks}
        bio={artist.bio}
        credit={artist.credit}
      />
      <section className="relative overflow-hidden rounded-card md:hidden">
        <Cover from={artist.from} to={artist.to} image={artist.image} className="h-[420px] w-full opacity-80" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/40 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-6 md:p-10">
          {artist.verified && <p className="label">Verified artist</p>}
          <h1 className="font-display mt-1 text-5xl font-semibold sm:text-7xl">{artist.name}</h1>
          <p className="mt-2 text-sm text-mist">{artist.genres.join(" · ")}</p>
        </div>
      </section>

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
