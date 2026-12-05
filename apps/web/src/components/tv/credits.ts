import type { Title } from "@davimax/core";

/** Credit line values shown on the TV home (director, year, length, genre). */
export function credits(t: Title) {
  const length =
    t.kind === "series"
      ? `${t.seasons?.reduce((n, s) => n + s.episodes.length, 0) ?? 0} episodes`
      : t.durationMin
        ? `${t.durationMin} min`
        : "Short";
  return { director: t.director ?? "Independent", year: String(t.year), length, genre: t.genres.slice(0, 2).join(", ") };
}
