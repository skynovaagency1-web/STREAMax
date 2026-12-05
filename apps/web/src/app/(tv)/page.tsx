import { ROWS, TITLES, publicTitle, ratingAllowed, rowTitles, type Title } from "@davimax/core";
import { getParental } from "@/lib/parental";
import { TvCover } from "@/components/tv/TvCover";
import { TvLanding } from "@/components/tv/TvLanding";
import { img } from "@/lib/img";
import { Collections, Programme, Shelf } from "@/components/tv/Programme";
import { CreatorBanner } from "@/components/CreatorBanner";

/** Only titles with real artwork are shown on the home page (no generated placeholder posters). */
const real = (t: Title) => Boolean(t.artwork.poster);

export default async function HomePage() {
  const { limit } = await getParental();
  const ok = (list: Title[]) => list.filter((t) => real(t) && ratingAllowed(t.rating, limit)).map(publicTitle);
  const row = (id: string) => ok(rowTitles(ROWS.find((r) => r.id === id)!));
  const unique = (list: Title[]) => list.filter((x, k) => list.findIndex((y) => y.id === x.id) === k);

  const cover = unique([...ok(TITLES.filter((t) => t.featured)), ...row("trending")]).slice(0, 6);
  const classics = row("classics");
  const shorts = row("shorts");
  const series = row("series");
  const programme = unique([...row("trending"), ...classics, ...shorts]).filter((t) => !cover.slice(0, 1).some((c) => c.id === t.id)).slice(0, 10);
  const date = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" }).format(new Date());
  const still = (list: Title[], k = 0) => list[k]?.artwork.backdrop ?? list[k]?.artwork.poster;

  const stills = unique([...classics, ...shorts, ...cover])
    .map((t) => t.artwork.backdrop ?? t.artwork.poster)
    .filter((u): u is string => Boolean(u))
    .map((u) => img(u)!)
    .filter((u) => u.startsWith("/")) // same-origin only, so the 3D film strip can draw them
    .slice(0, 8);
  const count = ok(TITLES).length;

  return (
    <div className="space-y-20 pb-10 sm:space-y-28">
      <TvLanding stills={stills} count={count} />
      <TvCover titles={cover} date={date} />
      <Programme n={1} titles={programme} />
      <Collections
        n={2}
        items={[
          { label: "The silent era", line: "Méliès to Murnau, 1902 to 1927. Restored prints, no subscription.", href: "/browse/classics", image: still(classics, 1), count: classics.length },
          { label: "Open movies", line: "Short films from the Blender Studio, released under Creative Commons.", href: "/browse/shorts", image: still(shorts, 2), count: shorts.length },
          { label: "Series", line: "Feuillade's serial and other episodes to watch in order.", href: "/browse/series", image: still(series), count: series.length },
        ]}
      />
      <Shelf n={3} title="Silent classics" note="Public-domain films, free with ads." titles={classics} href="/browse/classics" />
      <Shelf n={4} title="Animated & sci-fi shorts" titles={shorts} href="/browse/shorts" />
      <CreatorBanner />
    </div>
  );
}
