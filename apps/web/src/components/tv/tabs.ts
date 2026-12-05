export type LaneTab = { href: string; label: string; icon: "you" | "new" | "film" | "series" | "free" | "classic" };

export const TV_TABS: LaneTab[] = [
  { href: "/browse/free", label: "Free", icon: "free" },
  { href: "/browse/movies", label: "Films", icon: "film" },
  { href: "/browse/series", label: "Series", icon: "series" },
  { href: "/browse/classics", label: "Classics", icon: "classic" },
  { href: "/browse/shorts", label: "Shorts", icon: "new" },
  { href: "/browse/creators", label: "Creators", icon: "you" },
];
