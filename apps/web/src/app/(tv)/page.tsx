import { ROWS, TITLES, publicTitle, ratingAllowed, rowTitles, type Title } from "@davimax/core";
import { getParental } from "@/lib/parental";
import { FilmstripHero } from "@/components/FilmstripHero";
import { FilmRing } from "@/components/FilmRing";
import { PosterRow } from "@/components/PosterRow";
import { CreatorBanner } from "@/components/CreatorBanner";

export default async function HomePage() {
  const { limit } = await getParental();
  const ok = (list: Title[]) => list.filter((t) => ratingAllowed(t.rating, limit));
  const featured = ok(TITLES.filter((t) => t.featured));
  const [classics, shorts, trending, ...rest] = ROWS;
  const hrefFor: Record<string, string> = {
    classics: "/browse/classics", shorts: "/browse/shorts", free: "/browse/free", series: "/browse/series", movies: "/browse/movies" };

  return (
    <div className="space-y-10">
      <FilmstripHero
        titles={[...featured, ...ok(rowTitles(trending)), ...ok(rowTitles(classics))]
          .filter((x, k, all) => all.findIndex((y) => y.id === x.id) === k)
          .slice(0, 12)
          .map(publicTitle)}
      />
      <FilmRing label={trending.label} titles={ok(rowTitles(trending)).map(publicTitle)} />
      <PosterRow label={shorts.label} titles={ok(rowTitles(shorts)).map(publicTitle)} href={hrefFor.shorts} />
      <PosterRow label={classics.label} titles={ok(rowTitles(classics)).map(publicTitle)} href={hrefFor.classics} />
      {rest.slice(0, 2).map((row) => (
        <PosterRow key={row.id} label={row.label} titles={ok(rowTitles(row)).map(publicTitle)} href={hrefFor[row.id]} />
      ))}
      <CreatorBanner />
      {rest.slice(2).map((row) => (
        <PosterRow key={row.id} label={row.label} titles={ok(rowTitles(row)).map(publicTitle)} href={hrefFor[row.id]} />
      ))}
    </div>
  );
}
