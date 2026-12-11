/**
 * Davimaxx trust and safety rules (Step 5): French age ratings and parental controls,
 * upload rights and licence, SACEM details, user reports and takedown notices.
 * Pure functions so the web app, mobile and TV apps share them.
 */

/** French age ratings used by Arcom (signalétique jeunesse). */
export type AgeRating = "TP" | "10" | "12" | "16" | "18";

export const AGE_RATINGS: { id: AgeRating; label: string; short: string; minAge: number; note: string }[] = [
  { id: "TP", label: "Tous publics", short: "TP", minAge: 0, note: "Suitable for everyone" },
  { id: "10", label: "Déconseillé aux moins de 10 ans", short: "-10", minAge: 10, note: "Not advised under 10" },
  { id: "12", label: "Déconseillé aux moins de 12 ans", short: "-12", minAge: 12, note: "Not advised under 12" },
  { id: "16", label: "Déconseillé aux moins de 16 ans", short: "-16", minAge: 16, note: "Not advised under 16" },
  { id: "18", label: "Déconseillé aux moins de 18 ans", short: "-18", minAge: 18, note: "Adults only" },
];

export const isAgeRating = (v: unknown): v is AgeRating => AGE_RATINGS.some((r) => r.id === v);

export const ratingInfo = (r: AgeRating) => AGE_RATINGS.find((x) => x.id === r)!;

const rank = (r: AgeRating) => AGE_RATINGS.findIndex((x) => x.id === r);

/**
 * Parental control: the highest rating a profile may watch. `null` means no limit.
 * A title passes when its rating is at or below the limit.
 */
export function ratingAllowed(rating: AgeRating, limit: AgeRating | null): boolean {
  return limit === null || rank(rating) <= rank(limit);
}

/** Parental PIN: exactly 4 digits. */
export const isValidPin = (pin: unknown): pin is string => typeof pin === "string" && /^\d{4}$/.test(pin);

/**
 * SACEM details for a music upload. Writers who are SACEM members give their
 * IPI (Interested Party Information) name number, 9 to 11 digits. The ISWC of the work
 * is optional (T-123.456.789-0).
 */
export interface SacemInfo {
  member: boolean;
  ipi?: string;
  iswc?: string;
}

export function validateSacem(s: SacemInfo): string | null {
  if (!s.member) return null;
  const ipi = (s.ipi ?? "").replace(/\s/g, "");
  if (!/^\d{9,11}$/.test(ipi)) return "Enter your SACEM IPI number (9 to 11 digits).";
  if (s.iswc && !/^T-?\d{3}\.?\d{3}\.?\d{3}-?\d$/.test(s.iswc.trim())) return "ISWC looks wrong. Use the form T-123.456.789-0, or leave it empty.";
  return null;
}

/** Version of the creator licence the uploader accepts. Bump when /legal/terms changes. */
export const CREATOR_LICENCE_VERSION = "2026-12";

export type UploadKind = "track" | "film" | "episode";

export interface UploadDeclaration {
  kind: UploadKind;
  title: string;
  /** "I own or control all rights in this content (recording, composition, images, music)." */
  rightsConfirmed: boolean;
  /** Non-exclusive, worldwide licence to Davimaxx to host, stream and sell, 70/30 split. */
  licenceAccepted: boolean;
  /** Required for films and episodes; optional for music (defaults to TP). */
  rating?: AgeRating;
  sacem?: SacemInfo;
  /** Music only: let Davimaxx filmmakers use this track in their films. */
  filmSync?: FilmSync;
  /** Release details: year, genre, credits, pricing, ISRC, tags, tracklist, soundtrack links. */
  meta?: Record<string, string>;
}

/**
 * "License for Davimaxx films": a composer lets indie filmmakers on Davimaxx use a track.
 * When a film uses it, the creator 70% of that film is split between filmmaker and composer.
 */
export interface FilmSync {
  allowed: boolean;
  /** Composer's part of the creator share, in basis points (1000 to 5000 = 10% to 50%). */
  composerBps: number;
}
export const FILM_SYNC_DEFAULT_BPS = 1500;
export const FILM_SYNC_MIN_BPS = 1000;
export const FILM_SYNC_MAX_BPS = 5000;

/** Returns a list of problems; empty means the upload can go to the moderation queue. */
export function validateUpload(u: UploadDeclaration): string[] {
  const errors: string[] = [];
  if (!u.title?.trim()) errors.push("Add a title.");
  if (!u.rightsConfirmed) errors.push("Confirm that you own or control the rights.");
  if (!u.licenceAccepted) errors.push("Accept the non-exclusive Davimaxx licence.");
  if (u.kind !== "track" && !isAgeRating(u.rating)) errors.push("Choose an age rating.");
  if (u.rating !== undefined && !isAgeRating(u.rating)) errors.push("Unknown age rating.");
  if (u.kind === "track" && u.sacem) {
    const e = validateSacem(u.sacem);
    if (e) errors.push(e);
  }
  if (u.filmSync?.allowed) {
    if (u.kind !== "track") errors.push("Only music can be licensed for Davimaxx films.");
    const b = u.filmSync.composerBps;
    if (!Number.isInteger(b) || b < FILM_SYNC_MIN_BPS || b > FILM_SYNC_MAX_BPS) errors.push("The composer share for films must be between 10% and 50%.");
  }
  return errors;
}

/** Reasons a viewer can give with the report button. */
export const REPORT_REASONS = [
  { id: "copyright", label: "Copyright or rights problem" },
  { id: "rating", label: "Wrong age rating" },
  { id: "hateful", label: "Hateful or violent content" },
  { id: "sexual", label: "Sexual content" },
  { id: "illegal", label: "Other illegal content" },
  { id: "quality", label: "Broken or poor quality" },
  { id: "other", label: "Something else" },
] as const;

export type ReportReason = (typeof REPORT_REASONS)[number]["id"];

export const isReportReason = (v: unknown): v is ReportReason => REPORT_REASONS.some((r) => r.id === v);

/** Items in the moderation queue. */
export type ModerationStatus = "pending" | "approved" | "rejected" | "removed";

/**
 * Takedown notice (LCEN art. 6 and EU Digital Services Act art. 16):
 * who is complaining, which content, why, and a statement of good faith.
 */
export interface TakedownNotice {
  name: string;
  email: string;
  /** The content on Davimaxx (link or title). */
  contentUrl: string;
  /** The original work or the right that is infringed. */
  work: string;
  reason: string;
  goodFaith: boolean;
  accurate: boolean;
}

export function validateTakedown(n: TakedownNotice): string[] {
  const errors: string[] = [];
  if (!n.name?.trim()) errors.push("Add your name or company name.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(n.email ?? "")) errors.push("Add a valid email address.");
  if (!n.contentUrl?.trim()) errors.push("Say which content on Davimaxx you mean.");
  if (!n.work?.trim()) errors.push("Describe your work or the right concerned.");
  if ((n.reason ?? "").trim().length < 20) errors.push("Explain why the content is unlawful (20 characters or more).");
  if (!n.goodFaith) errors.push("Confirm that you act in good faith.");
  if (!n.accurate) errors.push("Confirm that the information is accurate.");
  return errors;
}

/** Cookie consent choice. Only strictly necessary cookies are set without it. */
export type ConsentChoice = "accepted" | "refused";
export const CONSENT_COOKIE = "davimax_consent";
/** CNIL guidance: ask again after about 6 months. */
export const CONSENT_MAX_AGE_DAYS = 180;
