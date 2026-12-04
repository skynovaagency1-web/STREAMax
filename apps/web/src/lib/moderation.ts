import "server-only";
import { authEnabled } from "./env";
import { createSupabaseAdmin } from "./supabase/server";
import { getViewer } from "./viewer";

/** Moderators are the signed-in accounts listed in MODERATOR_EMAILS (comma separated). */
export async function isModerator(): Promise<boolean> {
  if (!authEnabled) return false;
  const viewer = await getViewer();
  const list = (process.env.MODERATOR_EMAILS ?? "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  return Boolean(viewer?.email && list.includes(viewer.email.toLowerCase()));
}

export interface QueueItem {
  id: string;
  table: "submissions" | "reports" | "takedown_requests";
  title: string;
  detail: string;
  createdAt: string;
}

/** Everything waiting for a decision, oldest first. */
export async function moderationQueue(): Promise<QueueItem[]> {
  const db = createSupabaseAdmin();
  const [subs, reports, takedowns] = await Promise.all([
    db.from("submissions").select("id, kind, title, age_rating, sacem_member, created_at").eq("status", "pending").order("created_at"),
    db.from("reports").select("id, item_type, item_id, reason, details, created_at").eq("status", "open").order("created_at"),
    db.from("takedown_requests").select("id, claimant_name, content_url, work, created_at").eq("status", "pending").order("created_at"),
  ]);
  return [
    ...(subs.data ?? []).map((r) => ({
      id: r.id,
      table: "submissions" as const,
      title: `Upload: ${r.title}`,
      detail: `${r.kind} · rating ${r.age_rating ?? "TP"}${r.sacem_member ? " · SACEM member" : ""}`,
      createdAt: r.created_at,
    })),
    ...(reports.data ?? []).map((r) => ({
      id: r.id,
      table: "reports" as const,
      title: `Report: ${r.item_type} ${r.item_id}`,
      detail: `${r.reason}${r.details ? ` · ${r.details}` : ""}`,
      createdAt: r.created_at,
    })),
    ...(takedowns.data ?? []).map((r) => ({
      id: r.id,
      table: "takedown_requests" as const,
      title: `Takedown: ${r.content_url}`,
      detail: `${r.claimant_name} · ${r.work}`,
      createdAt: r.created_at,
    })),
  ].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}
