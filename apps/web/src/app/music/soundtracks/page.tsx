import Link from "next/link";
import type { Metadata } from "next";
import { getMusicPlaylist, getTrack, titlesWithSoundtracks } from "@davimax/core";
import { getEntitlements } from "@/lib/entitlements";
import { toPlayable } from "@/lib/music";
import { productHome } from "@/lib/links";
import { Cover } from "@/components/music/Cover";
import { PlayButton } from "@/components/music/PlayButton";
import { TrackShelf } from "@/components/music/TrackShelf";

export const metadata: Metadata = {
  title: "Film Scores & Soundtracks",
  description: "The soundtrack and featured music of every film and series on Davimaxx TV.",
};

const tracksOf = (ids: string[]) => ids.map((id) => getTrack(id)).filter((t): t is NonNullable<typeof t> => Boolean(t));

/** Film Scores: one 1:1 card per Davimaxx TV title, with its soundtrack and a link to watch the film. */
export default async function SoundtracksPage() {
  const e = await getEntitlements();
  const tv = productHome("tv").replace(/\/$/, "");
  const films = titlesWithSoundtracks().map(({ title, soundtrack }) => ({ title, soundtrack, tracks: toPlayable(tracksOf(soundtrack.trackIds), e) }));
  const silent = films.filter((f) => f.title.source.type === "public-domain");
  const open = films.filter((f) => f.title.source.type !== "public-domain");
  const scores = getMusicPlaylist("cinema-scores");

  return (
    <div className="mx-auto max-w-[1400px] space-y-14 px-4 pt-10 sm:px-8">
      <section className="max-w-3xl">
        <p className="label">Davimaxx Music · Film Scores</p>
        <h1 className="font-display mt-1 text-4xl leading-tight font-semibold sm:text-6xl">Original soundtracks, from Davimaxx TV.</h1>
        <p className="mt-3 text-mist">
          Every film and series on Davimaxx TV has its own soundtrack here. For the silent classics, it is the repertoire that cinema
          pianists and orchestras played under them; for the open movies, independent tracks picked by our team. Composers can
          upload their own scores and link them to a film in the Creator Studio.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          {films[0] && <PlayButton tracks={films.flatMap((f) => f.tracks).slice(0, 40)} label="Shuffle the scores" />}
          <Link href="/music/studio#new-release" className="glass liquid-press rounded-full px-5 py-3 text-sm">Upload a soundtrack</Link>
        </div>
      </section>

      {scores && <TrackShelf eyebrow="Playlist" title={scores.name} tracks={toPlayable(tracksOf(scores.trackIds), e)} href={`/music/playlist/${scores.slug}`} />}

      <FilmGrid heading="Silent film scores" films={silent} tv={tv} />
      <FilmGrid heading="Open movies & shorts" films={open} tv={tv} />
    </div>
  );
}

function FilmGrid({ heading, films, tv }: { heading: string; films: { title: import("@davimax/core").Title; tracks: Awaited<ReturnType<typeof toPlayable>> }[]; tv: string }) {
  if (!films.length) return null;
  return (
    <section>
      <h2 className="font-display text-2xl font-semibold sm:text-3xl">{heading}</h2>
      <div className="mt-5 grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-5">
        {films.map(({ title, tracks }) => (
          <article key={title.id} id={title.slug} className="scroll-mt-24">
            <Cover
              from={title.artwork.from}
              to={title.artwork.to}
              image={title.artwork.backdrop ?? title.artwork.poster}
              label={title.name}
              className="aspect-square rounded-card shadow-[0_24px_40px_-24px_rgb(60_42_33/0.6)]"
            />
            <p className="mt-2 font-mono text-[10px] text-mist">{tracks.length} tracks · {title.year}</p>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
              <PlayButton tracks={tracks} label="Play" />
              <a href={`${tv}/title/${title.slug}`} className="text-xs underline underline-offset-4 hover:text-white">Watch film ↗</a>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
