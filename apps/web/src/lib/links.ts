import { musicUrl, tvUrl } from "./env";

/** Links between the two products: absolute when each has its own domain, else /music and /. */
export function productHome(product: "music" | "tv"): string {
  if (product === "music") return musicUrl || "/music";
  return tvUrl || "/";
}

/** The film-music playlist on Davimaxx Music, linked from the TV pages. */
export const SCORES_PLAYLIST = "cinema-scores";
export function musicLink(path: string): string {
  const home = productHome("music");
  return home.replace(/\/$/, "") + path;
}
