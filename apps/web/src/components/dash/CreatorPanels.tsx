import { CREATOR_SHARE, buildStatement, checklistFor, verificationProgress, type CreatorApplication, type EarningEntry } from "@davimax/core";
import { Checklist, Panel, ProgressBar, StatusPill, fmtDate, fmtEur } from "./ui";

/** Where the creator is in Davimaxx's verification, and what they still have to send. */
export function VerificationPanel({ app }: { app: CreatorApplication }) {
  const p = verificationProgress(app);
  const todo = checklistFor(app).filter((c) => !c.done);
  const lastNote = app.notes[app.notes.length - 1];
  const verified = app.status === "verified";
  return (
    <Panel title="Verification" action={<StatusPill status={app.status} />}>
      <ProgressBar percent={p.percent} label={`${p.done} of ${p.total} steps done`} />
      <p className="mt-3 text-sm text-mist">
        {verified
          ? "Your account is verified: your releases go live after a quick check, and you get paid every month."
          : app.status === "changes_requested"
            ? "The Davimaxx team asked for changes. See the message below."
            : app.status === "suspended" || app.status === "rejected"
              ? "Your account is on hold. Contact the Davimaxx team if you think this is a mistake."
              : "We usually check new accounts within 2 working days."}
      </p>
      {lastNote && !verified && (
        <blockquote className="mt-3 rounded-2xl border border-white/15 bg-white/5 px-4 py-3 text-sm">
          “{lastNote.text}” <span className="block font-mono text-[11px] text-mist">{lastNote.by} · {fmtDate(lastNote.at)}</span>
        </blockquote>
      )}
      {todo.length > 0 && (
        <>
          <p className="label mt-4">{verified ? "Optional extras" : "Still to do"}</p>
          <Checklist items={todo} />
        </>
      )}
    </Panel>
  );
}

const SOURCE_LABEL = { rental: "Rentals (48h)", purchase: "Purchases", tip: "Tips", "subscription-pool": "Subscriber share" };

/** This month's money: every sale and tip, split 70/30 when it happens. */
export function StatementPanel({ creatorId, ledger }: { creatorId: string; ledger: EarningEntry[] }) {
  const s = buildStatement(creatorId, "2026-12", ledger);
  return (
    <Panel title="Earnings · December 2026" hint={`You keep ${Math.round(CREATOR_SHARE * 100)}% of everything your work earns.`}>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[420px] text-left text-sm">
          <thead className="text-mist">
            <tr className="border-b border-white/10">
              <th className="py-2 font-medium">Source</th>
              <th className="py-2 text-right font-medium">Count</th>
              <th className="py-2 text-right font-medium">Gross</th>
              <th className="py-2 text-right font-medium">You (70%)</th>
            </tr>
          </thead>
          <tbody>
            {s.lines.map((l) => (
              <tr key={l.source} className="border-b border-white/5">
                <td className="py-2.5">{SOURCE_LABEL[l.source]}</td>
                <td className="py-2.5 text-right font-mono text-xs text-mist">{l.count}</td>
                <td className="py-2.5 text-right text-mist">{fmtEur(l.grossCents)}</td>
                <td className="py-2.5 text-right font-semibold text-amber">{fmtEur(l.creatorCents)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="font-semibold">
              <td className="py-3">Payout on 5 January</td><td />
              <td className="py-3 text-right text-mist">{fmtEur(s.grossCents)}</td>
              <td className="py-3 text-right text-amber">{fmtEur(s.payoutCents)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </Panel>
  );
}

export function PayoutPanel({ state }: { state?: string }) {
  return (
    <Panel title="Get paid" hint="Payouts go to your bank every month through Stripe. Stripe checks your identity and keeps your bank details; Davimaxx never sees them.">
      {state === "done" && <p className="mb-3 rounded-2xl bg-white/10 px-4 py-3 text-sm">Payout details saved. Stripe may take a few minutes to confirm them.</p>}
      {state === "demo" && <p className="mb-3 rounded-2xl bg-white/5 px-4 py-3 text-sm text-mist">Demo mode: payouts switch on once Stripe keys are added.</p>}
      <form action="/api/connect/onboard" method="post">
        <button className="btn brand-gradient rounded-full px-5 py-2.5 text-sm font-semibold text-on-accent">Set up payouts</button>
      </form>
    </Panel>
  );
}
