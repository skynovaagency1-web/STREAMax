import { musicUrl, tvUrl } from "./env";

/** Links between the two products: absolute when each has its own domain, else /music and /. */
export function productHome(product: "music" | "tv"): string {
  if (product === "music") return musicUrl || "/music";
  return tvUrl || "/";
}
