import type { AgeRating } from "./compliance";
export type TitleKind = "movie" | "series";

export type Genre =
  | "Action"
  | "Drama"
  | "Comedy"
  | "Sci-Fi"
  | "Thriller"
  | "Documentary"
  | "Romance"
  | "Animation"
  | "Horror"
  | "Adventure"
  | "Fantasy"
  | "Western";

/** Who supplied the title: licensed by Davimaxx or uploaded by a creator. */
export type TitleSource =
  | { type: "licensed" }
  | { type: "creator"; creatorId: string }
  /** Public-domain film. `archiveId` is its Internet Archive identifier. */
  | { type: "public-domain"; archiveId: string }
  /** Creative Commons film (e.g. Blender open movies): free to stream if credited. */
  | { type: "creative-commons"; archiveId: string; license: string; credit: string };

export interface Artwork {
  /** Two hex colours used to render generated key art until real posters are uploaded. */
  from: string;
  to: string;
  /** Optional real image URLs (poster 2:3, backdrop 16:9). */
  poster?: string;
  backdrop?: string;
}

export interface Episode {
  id: string;
  number: number;
  title: string;
  synopsis: string;
  durationMin: number;
  /** This episode's own video (HLS or MP4). Falls back to the title's `streamUrl` when missing. */
  streamUrl?: string;
}

export interface Season {
  number: number;
  episodes: Episode[];
}

export interface Title {
  id: string;
  slug: string;
  kind: TitleKind;
  name: string;
  tagline: string;
  synopsis: string;
  year: number;
  /** French age rating (Arcom signalétique). See compliance.ts. */
  rating: AgeRating;
  genres: Genre[];
  /** Movie runtime in minutes (movies only). */
  durationMin?: number;
  seasons?: Season[];
  artwork: Artwork;
  source: TitleSource;
  /** Minimum plan required. "free" titles are playable with ads. */
  minPlan: PlanId;
  /** Stream URL: HLS (.m3u8) or progressive MP4. Demo titles share a public test stream. */
  streamUrl: string;
  /** Pay-per-view: rent (48h) or buy. Viewers without the plan can still unlock the title this way. */
  ppv?: { rentCents: number; buyCents: number };
  /** Director credit, shown on the title page. */
  director?: string;
  featured?: boolean;
  isNew?: boolean;
}

export interface Creator {
  id: string;
  name: string;
  handle: string;
  /** Stripe Connect account id once onboarded. */
  payoutAccountId?: string;
}

export type PlanId = "free" | "standard" | "premium";

export interface Plan {
  id: PlanId;
  name: string;
  priceMonthlyCents: number;
  priceYearlyCents: number;
  ads: boolean;
  maxQuality: "720p" | "1080p" | "4K HDR";
  screens: number;
  /** Viewer profiles allowed on the account (each with its own list, progress and settings). */
  profiles: number;
  downloads: boolean;
  highlights: string[];
}

export interface Row {
  id: string;
  label: string;
  titleIds: string[];
}
