import { ROWS, TITLES, publicTitle, ratingAllowed, rowTitles, type Title } from "@davimax/core";
import { getParental } from "@/lib/parental";
import { TvLanding } from "@/components/tv/TvLanding";
import { img } from "@/lib/img";
import { TvLane } from "@/components/tv/TvLane";
import { TV_TABS } from "@/components/tv/tabs";
import { TrendingWall } from "@/components/tv/TrendingWall";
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
  const lane = unique([...cover, ...row("trending"), ...classics, ...series, ...shorts]);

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
      <TvLane
        label="Your video"
        eyebrow="Davimax TV · Tonight"
        heading="h2"
        titles={lane}
        tabs={[{ href: "/", label: "For you", icon: "you" }, ...TV_TABS]}
        current=""
        verticalWheel={false}
      />
      <TrendingWall titles={unique([...row("trending"), ...classics, ...shorts])} />
      <CreatorBanner />
    </div>
  );
}
