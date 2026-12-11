/**
 * Davimaxx is two products on one account: Music (music.davimaxx.com) and TV (tv.davimaxx.com).
 * Each can be switched on or off on its own, so Music can launch before TV.
 */
export type Product = "music" | "tv";

export const PRODUCTS: Record<Product, { name: string; host: string; tagline: string }> = {
  music: { name: "Davimaxx Music", host: "music.davimaxx.com", tagline: "Independent artists, streamed and supported." },
  tv: { name: "Davimaxx TV", host: "tv.davimaxx.com", tagline: "Films and series from independent filmmakers." },
};

/** Which product a host name belongs to, or null for a neutral host (localhost, workers.dev preview). */
export function productForHost(host: string | null | undefined): Product | null {
  const h = (host ?? "").toLowerCase().split(":")[0];
  if (h.startsWith("music.")) return "music";
  if (h.startsWith("tv.")) return "tv";
  return null;
}

/** Paths shared by both products: never prefixed or redirected. */
const SHARED = ["/api", "/auth", "/login", "/account", "/_next", "/soon", "/icon", "/favicon", "/design", "/bg", "/legal", "/admin", "/about", "/contact", "/faq", "/creators", "/join"];

export function isSharedPath(path: string): boolean {
  return SHARED.some((p) => path === p || path.startsWith(`${p}/`) || path.startsWith(`${p}.`));
}

/**
 * Decide what to do with a request. Music pages live under /music, TV pages at the root.
 * - music.* host: "/x" is served from "/music/x".
 * - tv.* host: "/music/..." moves to the music host.
 * - a switched-off product shows the "coming soon" page.
 */
export type RouteDecision =
  | { type: "next" }
  | { type: "rewrite"; path: string }
  | { type: "redirect"; url: string };

export function routeRequest(
  host: string | null | undefined,
  path: string,
  enabled: Record<Product, boolean>,
): RouteDecision {
  if (isSharedPath(path)) return { type: "next" };
  const hostProduct = productForHost(host);
  const pathProduct: Product = path === "/music" || path.startsWith("/music/") ? "music" : "tv";

  if (hostProduct === "music" && pathProduct === "tv") {
    // On the music host every page is a music page.
    const target = path === "/" ? "/music" : `/music${path}`;
    return enabled.music ? { type: "rewrite", path: target } : { type: "rewrite", path: "/soon/music" };
  }
  if (hostProduct === "tv" && pathProduct === "music") {
    const rest = path.replace(/^\/music/, "") || "/";
    return { type: "redirect", url: `https://${PRODUCTS.music.host}${rest}` };
  }
  if (!enabled[pathProduct]) {
    // Neutral host with TV off: send the home page to Music if it is on.
    if (pathProduct === "tv" && path === "/" && enabled.music && hostProduct === null) {
      return { type: "rewrite", path: "/music" };
    }
    return { type: "rewrite", path: `/soon/${pathProduct}` };
  }
  return { type: "next" };
}
