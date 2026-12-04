"use client";

import { useState } from "react";
import { REPORT_REASONS, type ReportReason } from "@davimax/core/compliance";

/** "Report" link that opens a small glass panel; the report goes to the moderation queue. */
export function ReportButton({ itemType, itemId }: { itemType: "title" | "track" | "album" | "artist"; itemId: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<ReportReason>("copyright");
  const [details, setDetails] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    const res = await fetch("/api/report", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ itemType, itemId, reason, details }),
    }).catch(() => null);
    setState(res?.ok ? "sent" : "error");
  }

  if (state === "sent") return <p className="text-sm text-mist" role="status">Thanks. Our team will review this report.</p>;

  return (
    <div className="relative z-40 inline-block text-left">
      <button
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="inline-flex items-center gap-1.5 text-sm text-mist underline-offset-4 hover:text-white hover:underline"
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
          <path d="M5 21V4m0 0h11l-2 4 2 4H5" />
        </svg>
        Report
      </button>
      {open && (
        <form onSubmit={send} className="glass absolute z-40 mt-2 w-80 space-y-3 rounded-card p-4 text-sm"
          style={{ background: "rgb(30 24 20 / 0.96)" }}>
          <p className="font-semibold">What's wrong?</p>
          <div className="space-y-1.5">
            {REPORT_REASONS.map((r) => (
              <label key={r.id} className="flex items-center gap-2">
                <input type="radio" name="reason" value={r.id} checked={reason === r.id} onChange={() => setReason(r.id)} />
                {r.label}
              </label>
            ))}
          </div>
          <textarea
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            rows={2}
            maxLength={2000}
            placeholder="Details (optional)"
            aria-label="Details"
            className="w-full rounded-xl border border-white/15 bg-transparent px-3 py-2 outline-none placeholder:text-mist"
          />
          {reason === "copyright" && (
            <p className="text-xs text-mist">
              Rights holder? Send a formal notice with the <a href="/legal/takedown" className="underline">takedown form</a>.
            </p>
          )}
          {state === "error" && <p className="text-xs">Could not send. Please try again.</p>}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="rounded-xl px-3 py-2 text-mist hover:text-white">Cancel</button>
            <button disabled={state === "sending"} className="btn brand-gradient rounded-xl px-4 py-2 font-semibold disabled:opacity-50">
              {state === "sending" ? "Sending…" : "Send report"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
