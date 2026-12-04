import type { Metadata } from "next";
import { authEnabled } from "@/lib/env";
import { isModerator, moderationQueue, type QueueItem } from "@/lib/moderation";

export const metadata: Metadata = { title: "Moderation", robots: { index: false } };

const ACTIONS: Record<QueueItem["table"], [string, string][]> = {
  submissions: [["approved", "Approve"], ["rejected", "Reject"]],
  reports: [["resolved", "Resolved"], ["dismissed", "Dismiss"]],
  takedown_requests: [["removed", "Remove content"], ["rejected", "Reject notice"]],
};

const DEMO: QueueItem[] = [
  { id: "d1", table: "submissions", title: "Upload: Nuit Blanche", detail: "track · rating TP · SACEM member", createdAt: "2026-12-04T09:12:00Z" },
  { id: "d2", table: "reports", title: "Report: title lagos-after-dark", detail: "rating · Should be -16, not -12", createdAt: "2026-12-04T10:40:00Z" },
  { id: "d3", table: "takedown_requests", title: "Takedown: https://music.davimax.com/album/x", detail: "Label SAS · Album X (2024)", createdAt: "2026-12-04T11:05:00Z" },
];

/** Moderation queue: uploads waiting for review, user reports and takedown notices. */
export default async function ModerationPage() {
  const live = authEnabled;
  if (live && !(await isModerator())) {
    return <p className="mx-auto max-w-xl px-4 pt-24 text-center text-mist">This page is for the Davimax moderation team.</p>;
  }
  const items = live ? await moderationQueue() : DEMO;
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 pt-12 pb-24">
      <div>
        <p className="label">Trust and safety</p>
        <h1 className="font-display mt-1 text-4xl font-semibold">Moderation queue</h1>
        <p className="mt-2 text-mist">
          {live ? `${items.length} waiting, oldest first.` : "Demo data. With Supabase connected, accounts listed in MODERATOR_EMAILS see the real queue."}
        </p>
      </div>
      {items.length === 0 && <p className="glass rounded-card p-6 text-mist">Nothing waiting. 🎉</p>}
      <ul className="space-y-3">
        {items.map((it) => (
          <li key={`${it.table}-${it.id}`} className="glass flex flex-wrap items-center justify-between gap-4 rounded-card p-5">
            <div className="min-w-0">
              <p className="font-semibold break-all">{it.title}</p>
              <p className="text-sm text-mist">{it.detail}</p>
              <p className="mt-1 font-mono text-[11px] text-mist">{new Date(it.createdAt).toLocaleString("fr-FR")}</p>
            </div>
            <div className="flex gap-2">
              {ACTIONS[it.table].map(([status, label]) => (
                <form key={status} action="/api/admin/moderation" method="post">
                  <input type="hidden" name="table" value={it.table} />
                  <input type="hidden" name="id" value={it.id} />
                  <input type="hidden" name="status" value={status} />
                  <button disabled={!live} className="btn rounded-xl border border-white/20 px-3 py-2 text-sm disabled:opacity-50">{label}</button>
                </form>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
