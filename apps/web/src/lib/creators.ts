import "server-only";
import { DEMO_APPLICATIONS, type CreatorApplication } from "@davimax/core/creators";
import { authEnabled } from "./env";
import { isModerator } from "./moderation";
import { createSupabaseAdmin } from "./supabase/server";
import { getViewer } from "./viewer";

/** Live = Supabase connected. Otherwise the admin site and dashboards show demo data. */
export const creatorsLive = authEnabled;

/** Admins are the accounts in MODERATOR_EMAILS (same team as moderation). Everyone in demo mode. */
export async function canAdmin(): Promise<boolean> {
  return creatorsLive ? isModerator() : true;
}

type Row = {
  id: string; kind: CreatorApplication["kind"]; name: string; legal_name: string; email: string;
  country: string; city: string; status: CreatorApplication["status"]; genres: string[]; bio: string;
  links: CreatorApplication["links"]; checks: CreatorApplication["checks"]; documents: CreatorApplication["documents"];
  flags: string[]; applied_at: string; creator_notes?: { author: string; text: string; created_at: string }[];
};

function fromRow(r: Row): CreatorApplication {
  return {
    id: r.id, kind: r.kind, name: r.name, legalName: r.legal_name, email: r.email, country: r.country, city: r.city,
    appliedAt: r.applied_at, status: r.status, genres: r.genres, bio: r.bio, links: r.links, checks: r.checks,
    documents: r.documents, flags: r.flags,
    // Content and stats come from submissions / earnings once uploads are live.
    content: [], stats: { followers: 0, plays30d: 0, earnings30dCents: 0 },
    notes: (r.creator_notes ?? []).map((n) => ({ by: n.author, at: n.created_at, text: n.text })),
  };
}

export async function listApplications(): Promise<CreatorApplication[]> {
  if (!creatorsLive) return DEMO_APPLICATIONS;
  const { data } = await createSupabaseAdmin().from("creator_applications").select("*").order("applied_at", { ascending: false });
  return (data ?? []).map((r) => fromRow(r as Row));
}

export async function getApplication(id: string): Promise<CreatorApplication | undefined> {
  if (!creatorsLive) return DEMO_APPLICATIONS.find((a) => a.id === id);
  const { data } = await createSupabaseAdmin()
    .from("creator_applications")
    .select("*, creator_notes(author, text, created_at)")
    .eq("id", id)
    .maybeSingle();
  return data ? fromRow(data as Row) : undefined;
}

/** The signed-in creator's own application (dashboards). */
export async function myApplication(): Promise<CreatorApplication | undefined> {
  if (!creatorsLive) return undefined;
  const viewer = await getViewer();
  if (!viewer) return undefined;
  const { data } = await createSupabaseAdmin()
    .from("creator_applications")
    .select("*, creator_notes(author, text, created_at)")
    .eq("user_id", viewer.id)
    .maybeSingle();
  return data ? fromRow(data as Row) : undefined;
}
