import "server-only";
import { cookies } from "next/headers";
import { isAgeRating, ratingAllowed, type AgeRating, type Title } from "@davimax/core";
import { authEnabled } from "./env";
import { createSupabaseServer } from "./supabase/server";
import { getViewer } from "./viewer";

/**
 * Parental controls. Signed-in accounts keep the setting on their profile;
 * demo visitors keep it in an http-only cookie on this device.
 * The PIN is stored only as a salted SHA-256 hash.
 */
export const PARENTAL_COOKIE = "davimax_parental";

export interface Parental {
  limit: AgeRating | null;
  pinHash: string | null;
}

const OFF: Parental = { limit: null, pinHash: null };

export function parseParental(raw: string | undefined): Parental {
  if (!raw) return OFF;
  try {
    const v = JSON.parse(decodeURIComponent(raw));
    return { limit: isAgeRating(v.limit) ? v.limit : null, pinHash: typeof v.pinHash === "string" ? v.pinHash : null };
  } catch {
    return OFF;
  }
}

export async function getParental(): Promise<Parental> {
  if (authEnabled) {
    const viewer = await getViewer();
    if (viewer) {
      const supabase = await createSupabaseServer();
      const { data } = await supabase.from("profiles").select("parental_max_rating, parental_pin_hash").eq("id", viewer.id).maybeSingle();
      return { limit: isAgeRating(data?.parental_max_rating) ? data.parental_max_rating : null, pinHash: data?.parental_pin_hash ?? null };
    }
  }
  return parseParental((await cookies()).get(PARENTAL_COOKIE)?.value);
}

/** Titles the current profile may see. */
export async function allowedTitles<T extends Pick<Title, "rating">>(list: T[]): Promise<T[]> {
  const { limit } = await getParental();
  return limit === null ? list : list.filter((t) => ratingAllowed(t.rating, limit));
}

export async function hashPin(pin: string, salt = crypto.randomUUID()): Promise<string> {
  const data = new TextEncoder().encode(`${salt}:${pin}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  const hex = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
  return `${salt}$${hex}`;
}

export async function checkPin(pin: string, stored: string | null): Promise<boolean> {
  if (!stored) return true;
  const [salt] = stored.split("$");
  return (await hashPin(pin, salt)) === stored;
}
