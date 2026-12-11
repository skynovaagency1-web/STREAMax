import Link from "next/link";
import type { Metadata } from "next";
import { applicationCounts } from "@davimax/core/creators";
import { AdminGate } from "@/components/dash/AdminGate";
import { CreatorRow } from "@/components/dash/CreatorRow";
import { Panel, StatTile, fmtEur, fmtNum } from "@/components/dash/ui";
import { listApplications } from "@/lib/creators";

export const metadata: Metadata = { title: "Overview" };
export const dynamic = "force-dynamic";

/** Admin home: what needs a decision today, and how the creator side of Davimaxx is doing. */
export default async function AdminHome() {
  const apps = await listApplications();
  const c = applicationCounts(apps);
  const queue = apps.filter((a) => a.status === "pending" || a.status === "in_review");
  const flagged = apps.filter((a) => a.flags.length > 0);
  const verified = apps.filter((a) => a.status === "verified");
  const plays = verified.reduce((s, a) => s + a.stats.plays30d, 0);
  const earnings = verified.reduce((s, a) => s + a.stats.earnings30dCents, 0);

  return (
    <AdminGate>
      <div>
        <p className="label">Davimaxx admin</p>
        <h1 className="font-display mt-1 text-4xl font-semibold sm:text-5xl">Creators at a glance</h1>
        <p className="mt-2 max-w-2xl text-mist">Check new music artists and filmmakers, verify their documents and rights, and keep an eye on accounts that need attention.</p>
      </div>

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatTile label="To review" value={String(c.toReview)} sub="New or in review" accent />
        <StatTile label="Waiting on creator" value={String(c.waitingOnCreator)} sub="Changes requested" />
        <StatTile label="Verified" value={String(c.verified)} sub={`${c.artists} artists · ${c.filmmakers} filmmakers in total`} />
        <StatTile label="Flagged" value={String(c.flagged)} sub="Reports, copyright, takedowns" />
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[1.4fr_1fr]">
        <Panel title="Review queue" hint="Oldest first. Open one to go through its checklist." action={<Link href="/admin/creators" className="text-sm text-mist hover:text-white">See all →</Link>}>
          {queue.length === 0 ? <p className="text-mist">Nothing waiting. 🎉</p> : (
            <ul className="-mx-3">{[...queue].reverse().map((a) => <CreatorRow key={a.id} app={a} />)}</ul>
          )}
        </Panel>
        <div className="space-y-6">
          <Panel title="Needs attention">
            {flagged.length === 0 ? <p className="text-mist">No flags.</p> : (
              <ul className="space-y-3">
                {flagged.map((a) => (
                  <li key={a.id}>
                    <Link href={`/admin/creators/${a.id}`} className="block rounded-2xl border border-[#d9b27c]/30 bg-[#d9b27c]/10 p-3 transition hover:bg-[#d9b27c]/15">
                      <p className="text-sm font-semibold">{a.name}</p>
                      {a.flags.map((f) => <p key={f} className="text-xs text-mist">! {f}</p>)}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <Panel title="Verified creators, last 30 days">
            <dl className="grid grid-cols-2 gap-4">
              <div><dt className="label !text-mist">Plays & views</dt><dd className="font-display mt-1 text-2xl font-semibold">{fmtNum(plays)}</dd></div>
              <div><dt className="label !text-mist">Paid to creators</dt><dd className="font-display mt-1 text-2xl font-semibold">{fmtEur(earnings)}</dd></div>
            </dl>
            <p className="mt-3 text-xs text-mist">Creators keep 70% of what their work earns, Davimaxx keeps 30%.</p>
          </Panel>
          <div className="grid gap-4 sm:grid-cols-2">
            <Link href="/admin/verification" className="glass block rounded-card p-5 transition hover:bg-white/5">
              <p className="label">Tools</p>
              <p className="mt-1 font-semibold">Verification →</p>
              <p className="text-sm text-mist">Who is missing what, and the proof to ask for in each country.</p>
            </Link>
            <Link href="/admin/payouts" className="glass block rounded-card p-5 transition hover:bg-white/5">
              <p className="label">Tools</p>
              <p className="mt-1 font-semibold">Payout calculator →</p>
              <p className="text-sm text-mist">What a filmmaker or artist gets paid this month.</p>
            </Link>
          </div>
          <Link href="/admin/moderation" className="glass block rounded-card p-5 transition hover:bg-white/5">
            <p className="label">Trust and safety</p>
            <p className="mt-1 font-semibold">Moderation queue →</p>
            <p className="text-sm text-mist">Uploads waiting for review, viewer reports and takedown notices.</p>
          </Link>
        </div>
      </div>
    </AdminGate>
  );
}
