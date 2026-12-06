import { ARTISTS, ROWS, TITLES, publicTitle, ratingAllowed, rowTitles, type Title } from "@davimax/core";
import { getParental } from "@/lib/parental";
import { TvLanding } from "@/components/tv/TvLanding";
import { img } from "@/lib/img";
import { TvLane } from "@/components/tv/TvLane";
import { TV_TABS } from "@/components/tv/tabs";
import { TrendingWall } from "@/components/tv/TrendingWall";
import { LandingAccordionItem, type AccordionImage } from "@/components/ui/interactive-image-accordion";
import { StillsGallery } from "@/components/tv/StillsGallery";
import { PosterStrip } from "@/components/tv/PosterStrip";
import { CreatorBanner } from "@/components/CreatorBanner";
import { SCORES_PLAYLIST, musicLink } from "@/lib/links";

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

  // Collections accordion: one distinct still per collection.
  const used = new Set<string>();
  const pick = (list: Title[]) => {
    const t = list.find((x) => !used.has(x.id) && (x.artwork.backdrop || x.artwork.poster)) ?? list[0];
    if (t) used.add(t.id);
    return img(t?.artwork.backdrop ?? t?.artwork.poster);
  };
  const free = ok(TITLES.filter((t) => t.minPlan === "free"));
  const movies = ok(TITLES.filter((t) => t.kind === "movie"));
  const collections: AccordionImage[] = [
    { id: "classics", title: "The silent era", line: "Méliès to Murnau, restored prints, free with short ads.", imageUrl: pick(classics), href: "/browse/classics" },
    { id: "shorts", title: "Open movies", line: "Animated and sci-fi shorts from the Blender Studio.", imageUrl: pick(shorts), href: "/browse/shorts" },
    { id: "series", title: "Series", line: "Serials and episodes to watch in order.", imageUrl: pick(series), href: "/browse/series" },
    { id: "films", title: "Films", line: "Feature films, to watch, rent or keep.", imageUrl: pick(movies), href: "/browse/movies" },
    { id: "free", title: "Free to watch", line: "No account needed. Press play.", imageUrl: pick(free), href: "/browse/free" },
    {
      id: "scores",
      title: "Cinema Scores",
      line: "The music of the silent era, on Davimax Music.",
      imageUrl: img(ARTISTS.find((a) => a.id === "a-saint-saens")?.image),
      background: "linear-gradient(160deg,#9a8875,#1a1511)",
      href: musicLink(`/playlist/${SCORES_PLAYLIST}`),
    },
  ];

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
      <LandingAccordionItem
        eyebrow="Davimax TV · Collections"
        title="Pick a mood, then a film."
        text="Silent classics, open movies, series, free picks and the scores behind them. Hover a panel to open it, tap again to go in."
        cta={{ label: "Browse everything", href: "/browse/free" }}
        items={collections}
      />
      <StillsGallery
        stills={unique([...classics, ...shorts, ...series, ...cover])
          .map((t) => img(t.artwork.backdrop ?? t.artwork.poster))
          .filter((u): u is string => Boolean(u))
          .slice(0, 12)}
      />
      <PosterStrip
        posters={lane
          .filter((t) => t.artwork.poster)
          .slice(0, 12)
          .map((t) => ({ src: img(t.artwork.poster)!, alt: t.name, caption: `${t.name} · ${t.year}`, href: `/title/${t.slug}` }))}
      />
      <TrendingWall titles={unique([...row("trending"), ...classics, ...shorts])} />
      <CreatorBanner />
    </div>
  );
}
