import Link from "next/link";
import { ALBUMS, ARTISTS, PLAYLISTS, TRACKS, getArtist, getTrack } from "@davimax/core";
import { getEntitlements } from "@/lib/entitlements";
import { toPlayable } from "@/lib/music";
import { Cover } from "@/components/music/Cover";
import { PlayButton } from "@/components/music/PlayButton";
import { TrackList } from "@/components/music/TrackList";

export default async function MusicHome() {
  const e = await getEntitlements();
  const featured = ARTISTS[0];
  const featuredTracks = toPlayable(TRACKS.filter((t) => t.artistId === featured.id), e);

  return (
    <div className="mx-auto max-w-[1400px] space-y-14 px-4 pt-10 sm:px-8">
      <section className="glass relative grid gap-8 overflow-hidden rounded-[2rem] p-6 md:grid-cols-[1.1fr_1fr] md:p-10">
        <div className="self-center">
          <p className="text-sm font-semibold tracking-wide text-amber uppercase">Featured artist</p>
          <h1 className="font-display mt-2 text-4xl font-extrabold sm:text-6xl">{featured.name}</h1>
          <p className="mt-3 max-w-lg text-mist">{featured.bio}</p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <PlayButton tracks={featuredTracks} />
            <Link href={`/music/artist/${featured.slug}`} className="rounded-full px-5 py-3 text-sm ring-1 ring-white/20 hover:bg-white/10">
              View artist
            </Link>
          </div>
          {featured.credit && <p className="mt-4 text-xs text-mist/70">{featured.credit}</p>}
        </div>
        <Cover from={featured.from} to={featured.to} image={featured.image} className="aspect-square rounded-[1.5rem] md:aspect-[4/5]" />
      </section>

      <section>
        <h2 className="font-display text-xl font-bold">Playlists</h2>
        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {PLAYLISTS.map((p) => (
            <Link key={p.id} href={`/music/playlist/${p.slug}`} className="group">
              <Cover from={p.from} to={p.to} label={p.name} className="aspect-square rounded-3xl transition group-hover:scale-[1.02]" />
              <p className="mt-2 line-clamp-2 text-xs text-mist">{p.description}</p>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <h2 className="font-display text-xl font-bold">Albums</h2>
        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {ALBUMS.map((a) => (
            <Link key={a.id} href={`/music/album/${a.slug}`} className="group">
              <Cover from={a.from} to={a.to} label={a.title} className="aspect-square rounded-3xl transition group-hover:scale-[1.02]" />
              <p className="mt-2 text-xs text-mist">{getArtist(a.artistId)?.name} · {a.year}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="grid gap-8 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <h2 className="font-display text-xl font-bold">Popular now</h2>
          <div className="mt-3">
            <TrackList tracks={toPlayable(PLAYLISTS[0].trackIds.map((id) => getTrack(id)!), e)} />
          </div>
        </div>
        <div className="glass rounded-[2rem] p-6">
          <p className="text-sm font-semibold tracking-wide text-amber uppercase">For artists</p>
          <h2 className="font-display mt-2 text-2xl font-bold">Upload your music. Keep 70%.</h2>
          <p className="mt-2 text-sm text-mist">
            Release the music you own on Davimax Music. Listeners stream, follow and tip you; you get 70% of everything your music earns, paid monthly.
          </p>
          <Link href="/studio" className="brand-gradient mt-5 inline-block rounded-full px-5 py-2.5 text-sm font-semibold text-ink-950">
            Open Creator Studio
          </Link>
        </div>
      </section>
    </div>
  );
}
