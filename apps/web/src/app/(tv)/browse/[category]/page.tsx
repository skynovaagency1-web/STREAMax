import { notFound } from "next/navigation";
import { TITLES, publicTitle, type Title } from "@davimax/core";
import { allowedTitles } from "@/lib/parental";
import { TvLane } from "@/components/tv/TvLane";
import { TV_TABS } from "@/components/tv/tabs";

const CATEGORIES: Record<string, { label: string; filter: (t: Title) => boolean }> = {
  classics: { label: "Timeless classics", filter: (t) => t.source.type === "public-domain" },
  shorts: { label: "Animated & sci-fi shorts", filter: (t) => t.source.type === "creative-commons" },
  series: { label: "Series", filter: (t) => t.kind === "series" },
  movies: { label: "Movies", filter: (t) => t.kind === "movie" },
  free: { label: "Free to watch", filter: (t) => t.minPlan === "free" },
  creators: { label: "From independent creators", filter: (t) => t.source.type === "creator" },
};


export function generateStaticParams() {
  return Object.keys(CATEGORIES).map((category) => ({ category }));
}

export default async function BrowsePage({ params }: { params: Promise<{ category: string }> }) {
  const { category } = await params;
  const cat = CATEGORIES[category];
  if (!cat) notFound();
  const all = await allowedTitles(TITLES.filter(cat.filter));
  // Titles with real artwork first; demo placeholders only when nothing else exists.
  const real = all.filter((t) => t.artwork.poster);
  const titles = (real.length ? [...real.filter((t) => t.featured), ...real.filter((t) => !t.featured)] : all).map(publicTitle);

  return (
    <div className="pb-6">
      <TvLane label={cat.label} titles={titles} tabs={TV_TABS} current={category} />
    </div>
  );
}
