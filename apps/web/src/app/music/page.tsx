import Link from "next/link";
import { ALBUMS, ARTISTS, PLAYLISTS, TRACKS, getArtist, getTrack } from "@davimax/core";
import { getEntitlements } from "@/lib/entitlements";
import { toPlayable } from "@/lib/music";
import { Cover } from "@/components/music/Cover";
import { PlayButton } from "@/components/music/PlayButton";
import { TrackList } from "@/components/music/TrackList";
import { FollowButton } from "@/components/music/FollowButton";
import { StackedCards } from "@/components/music/StackedCards";
import { RingShowcase } from "@/components/music/RingShowcase";
import { TRENDING, UPCOMING } from "@/lib/spotlight";
import { HeadsetStory } from "@/components/music/HeadsetStory";
import { img } from "@/lib/img";
import { LandingAccordionItem, type AccordionImage } from "@/components/ui/interactive-image-accordion";
import { PosterStrip } from "@/components/tv/PosterStrip";

export default async function MusicHome() {
  const e = await getEntitlements();
  const featured = ARTISTS[0];
  const featuredTracks = toPlayable(TRACKS.filter((t) => t.artistId === featured.id), e);

  // Playlist accordion: each panel shows the portrait of the playlist's lead artist over its colours.
  const moods: AccordionImage[] = PLAYLISTS.slice(0, 5).map((p) => {
    const lead = getArtist(getTrack(p.trackIds[0])?.artistId ?? "");
    return {
      id: p.id,
      title: p.name,
      line: p.description,
      imageUrl: img(lead?.image),
      background: `linear-gradient(160deg, ${p.from}, ${p.to})`,
      href: `/music/playlist/${p.slug}`,
    };
  });
  const faces = [...TRENDING, ...UPCOMING].filter((x, k, all) => all.findIndex((y) => y.id === x.id) === k);

  return (
    <>
    <HeadsetStory />
    <div className="mx-auto max-w-[1400px] space-y-14 px-4 pt-10 sm:px-8">
      {/* Centrepiece, after the reference photo: the artist floats on a sand plinth, with glass bubbles around. */}
      <section className="relative grid place-items-center pt-6 pb-4 text-center">
        <p className="label">Featured artist</p>
        <h1 className="font-display mt-2 text-5xl leading-none font-semibold sm:text-7xl">{featured.name}</h1>
        <p className="mt-3 max-w-xl text-mist">{featured.bio}</p>

        <div className="relative mt-10 flex w-full max-w-3xl items-end justify-center">
          <div className="relative">
            <Cover
              from={featured.from}
              to={featured.to}
              image={featured.image}
              className="h-80 w-60 rounded-t-full rounded-b-[28px] shadow-[0_40px_60px_-30px_rgb(60_42_33/0.7)] ring-8 ring-white/25 sm:h-96 sm:w-72"
            />
            {/* Plinth */}
            <div aria-hidden className="mx-auto -mt-3 h-12 w-[130%] -translate-x-[11.5%] rounded-[10px] bg-gradient-to-b from-[#e3d6c8] to-[#c2b09c] shadow-[0_30px_40px_-20px_rgb(60_42_33/0.6)]" />
          </div>
          <div className="absolute top-10 left-0 hidden sm:block">
            <PlayButton tracks={featuredTracks} />
          </div>
          <div className="absolute right-0 bottom-28 hidden sm:block">
            <FollowButton artistId={featured.id} bubble />
          </div>
        </div>

        <div className="mt-6 flex gap-3 sm:hidden">
          <PlayButton tracks={featuredTracks} />
          <FollowButton artistId={featured.id} bubble />
        </div>
        <div className="mt-6 flex items-center gap-3 text-sm">
          <Link href={`/music/artist/${featured.slug}`} className="underline underline-offset-4">View artist</Link>
          {featured.credit && <span className="text-mist">· {featured.credit}</span>}
        </div>
      </section>

      <RingShowcase title="Trending" accent="artists" lead="Turn the ring. The artist who stops in front of you is the one you hear next." items={TRENDING} />

      <LandingAccordionItem
        eyebrow="Davimax Music · Playlists"
        title="What's the mood?"
        text="Late-night jazz, deep focus, slow mornings. Hover a playlist to open it, tap again to listen."
        cta={{ label: "Open my library", href: "/music/library" }}
        items={moods}
      />

      <RingShowcase title="New" accent="arrivals" lead="Just landed on Davimax, with a few composers still on their way. Follow them to hear first." items={UPCOMING} />

      <section>
        <h2 className="font-display text-2xl font-semibold">Albums</h2>
        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {ALBUMS.map((a) => (
            <Link key={a.id} href={`/music/album/${a.slug}`} className="group">
              <Cover from={a.from} to={a.to} label={a.title} className="aspect-square rounded-card shadow-[0_24px_40px_-24px_rgb(60_42_33/0.6)] transition group-hover:-translate-y-1" />
              <p className="mt-2 text-xs text-mist">{getArtist(a.artistId)?.name} · {a.year}</p>
            </Link>
          ))}
        </div>
      </section>

      <div className="-mx-4 sm:-mx-8">
        <PosterStrip
          light
          eyebrow="Davimax Music · Artists"
          title="Scroll through the composers."
          posters={faces.map((x) => ({
            src: img(x.image)!,
            alt: x.name,
            caption: `${x.name} · ${x.slug ? x.genre : "Soon"}`,
            href: x.slug ? `/music/artist/${x.slug}` : undefined,
          }))}
        />
      </div>

      <section className="grid gap-8 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <h2 className="font-display text-2xl font-semibold">Popular now</h2>
          <div className="glass mt-3 rounded-card p-2">
            <TrackList tracks={toPlayable(PLAYLISTS[0].trackIds.map((id) => getTrack(id)!), e)} />
          </div>
        </div>
        <div>
          <h2 className="font-display text-2xl font-semibold">Your day</h2>
          <div className="mt-3"><StackedCards pick={featuredTracks[0]} /></div>
        </div>
      </section>
    </div>
    </>
  );
}
