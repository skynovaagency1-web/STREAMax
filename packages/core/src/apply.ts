import { COUNTRIES, countryInfo } from "./countries";
import type { CreatorKind } from "./creators";

/** "Join Davimaxx": what an artist or filmmaker fills in to apply, from any country. */
export interface CreatorApplicationForm {
  kind: CreatorKind;
  name: string;
  legalName: string;
  email: string;
  /** ISO code from COUNTRIES, or "XX" for another country (then countryOther is used). */
  country: string;
  countryOther?: string;
  city: string;
  bio: string;
  genres: string[];
  links: string[];
  /** 18 or over, or a parent / guardian will sign. */
  ageConfirmed: boolean;
  rightsConfirmed: boolean;
  privacyAccepted: boolean;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isHttpUrl(v: string): boolean {
  try {
    const u = new URL(v);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

/** Problems with an application, as keys the page translates. Empty = OK. */
export type ApplyError =
  | "kind" | "name" | "legalName" | "email" | "country" | "city" | "bio" | "links" | "age" | "rights" | "privacy";

export function validateApplicationForm(f: CreatorApplicationForm): ApplyError[] {
  const e: ApplyError[] = [];
  if (f.kind !== "artist" && f.kind !== "filmmaker") e.push("kind");
  if (!f.name.trim() || f.name.length > 80) e.push("name");
  if (!f.legalName.trim() || f.legalName.length > 120) e.push("legalName");
  if (!EMAIL.test(f.email.trim()) || f.email.length > 200) e.push("email");
  const known = COUNTRIES.some((c) => c.code === f.country);
  if (!known && !(f.country === "XX" && (f.countryOther ?? "").trim())) e.push("country");
  if (!f.city.trim() || f.city.length > 80) e.push("city");
  if (f.bio.trim().length < 20 || f.bio.length > 1200) e.push("bio");
  const links = f.links.filter((l) => l.trim());
  if (links.length === 0 || links.some((l) => !isHttpUrl(l.trim()))) e.push("links");
  if (!f.ageConfirmed) e.push("age");
  if (!f.rightsConfirmed) e.push("rights");
  if (!f.privacyAccepted) e.push("privacy");
  return e;
}

/** Country name to store on the application (English, as the admin site shows it). */
export function applicationCountryName(f: Pick<CreatorApplicationForm, "country" | "countryOther">): string {
  return f.country === "XX" ? (f.countryOther ?? "").trim() : countryInfo(f.country).name;
}

/** Short label for a link, from its host: instagram.com -> Instagram. */
export function linkLabel(url: string): string {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    const base = host.split(".").slice(-2, -1)[0] ?? host;
    return base.charAt(0).toUpperCase() + base.slice(1);
  } catch {
    return "Link";
  }
}

/* Contact form ------------------------------------------------------------------------- */

export const CONTACT_TOPICS = ["viewer", "creator", "rights", "press", "partners", "other"] as const;
export type ContactTopic = (typeof CONTACT_TOPICS)[number];

export interface ContactForm {
  name: string;
  email: string;
  topic: ContactTopic;
  message: string;
}

export function validateContactForm(f: ContactForm): ("name" | "email" | "topic" | "message")[] {
  const e: ("name" | "email" | "topic" | "message")[] = [];
  if (!f.name.trim() || f.name.length > 120) e.push("name");
  if (!EMAIL.test(f.email.trim())) e.push("email");
  if (!CONTACT_TOPICS.includes(f.topic)) e.push("topic");
  if (f.message.trim().length < 10 || f.message.length > 5000) e.push("message");
  return e;
}
