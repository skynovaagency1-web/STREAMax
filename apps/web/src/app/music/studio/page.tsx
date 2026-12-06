import Link from "next/link";
import type { Metadata } from "next";
import { UploadForm } from "@/components/UploadForm";
import { StudioSwitch } from "@/components/StudioSwitch";
import { PayoutPanel, StatementPanel, VerificationPanel } from "@/components/dash/CreatorPanels";
import { BarChart, Checklist, Panel, Pill, RankBars, StatTile, fmtDate, fmtEur, fmtNum } from "@/components/dash/ui";
import { myApplication } from "@/lib/creators";
import { ARTIST_DEMO as D, demoApplication } from "@/lib/dashboards";

export const metadata: Metadata = { title: "Creator Studio · Music" };
export const dynamic = "force-dynamic";

/** Everything an artist needs for their career on Davimax: audience, releases, money, next steps. */
export default async function ArtistDashboard({ searchParams }: { searchParams: Promise<{ preview?: string; payouts?: string }> }) {
  const sp = await searchParams;
  const app = (await myApplication()) ?? demoApplication(sp.preview === "new" ? D.newId : D.verifiedId);
  const isNew = app.status !== "verified";
  const total = D.streams.reduce((s, d) => s + d.value, 0);
  const s = (n: number) => (isNew ? 0 : n);

  return (
    <div className="mx-auto max-w-[1400px] space-y-6 px-4 pt-8 sm:px-8">
      <StudioSwitch current="music" />
      <section className="glass flex flex-wrap items-end justify-between gap-4 rounded-card p-6">
        <div>
          <p className="label">Artist dashboard</p>
          <h1 className="font-display mt-1 text-4xl font-semibold sm:text-5xl">Bonjour, {app.name.split(" ")[0]}</h1>
          <p className="mt-1 text-mist">{isNew ? "Finish verification to publish your first release." : "Here is how your music did over the last 30 days."}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href={sp.preview === "new" ? "/music/studio" : "/music/studio?preview=new"} className="rounded-full border border-white/15 px-3 py-1.5 text-xs text-mist hover:text-white">
            Demo: {sp.preview === "new" ? "see a verified artist" : "see a new artist"}
          </Link>
          <a href="#upload" className="btn brand-gradient rounded-full px-5 py-2.5 text-sm font-semibold text-on-accent">Upload music</a>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatTile label="Streams · 30 days" value={fmtNum(s(total))} sub={isNew ? "—" : "+21% vs previous 30 days"} accent />
        <StatTile label="Monthly listeners" value={fmtNum(s(D.listeners))} sub={isNew ? "—" : `+${D.listenersChange}%`} />
        <StatTile label="Followers" value={fmtNum(s(D.followers))} sub={isNew ? "—" : `+${D.followersNew} this month`} />
        <StatTile label="Saved to libraries" value={fmtNum(s(D.saves))} sub={isNew ? "—" : "Tracks saved by listeners"} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          {!isNew && (
            <Panel title="Streams per day" hint="Last 30 days. Gymnopédie No. 1 came out on 26 Nov.">
              <BarChart data={D.streams} unit="streams" />
            </Panel>
          )}
          {!isNew && (
            <Panel title="Top tracks">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[480px] text-left text-sm">
                  <thead className="text-mist">
                    <tr className="border-b border-white/10">
                      <th className="py-2 font-medium">#</th><th className="py-2 font-medium">Track</th>
                      <th className="py-2 text-right font-medium">Streams</th><th className="py-2 text-right font-medium">Saves</th>
                      <th className="py-2 text-right font-medium">vs last month</th>
                    </tr>
                  </thead>
                  <tbody>
                    {D.topTracks.map((t, i) => (
                      <tr key={t.title} className="border-b border-white/5">
                        <td className="py-2.5 font-mono text-xs text-mist">{i + 1}</td>
                        <td className="py-2.5"><p className="font-medium">{t.title}</p><p className="text-xs text-mist">{t.release}</p></td>
                        <td className="py-2.5 text-right">{fmtNum(t.plays)}</td>
                        <td className="py-2.5 text-right text-mist">{fmtNum(t.saves)}</td>
                        <td className="py-2.5 text-right font-mono text-xs">{t.change > 0 ? `▲ ${t.change}%` : `▼ ${-t.change}%`}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
          )}
          {!isNew && (
            <div className="grid gap-6 md:grid-cols-2">
              <Panel title="Where your listeners are"><RankBars rows={D.cities} /></Panel>
              <Panel title="How they find you"><RankBars rows={D.sources} format={(n) => `${n}%`} /></Panel>
            </div>
          )}
          <div id="releases" className="scroll-mt-24">
            <Panel title="Releases" hint="Plan releases on a Friday, and pitch them to our editors 2 weeks before.">
              {isNew ? <p className="text-mist">No releases yet. Upload your first track below; it goes live once your account is verified.</p> : (
                <ul className="divide-y divide-white/10">
                  {D.releases.map((r) => (
                    <li key={r.title} className="flex flex-wrap items-center gap-3 py-3">
                      <div className="min-w-0 flex-1"><p className="font-medium">{r.title}</p><p className="text-xs text-mist">{r.kind} · {fmtDate(r.date)}</p></div>
                      <Pill tone={r.state === "Live" ? "ok" : "wait"}>{r.state}</Pill>
                      {r.state === "Scheduled" && <button className="btn rounded-full border border-white/20 px-3 py-1 text-xs">Pitch to playlists</button>}
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>
          <StatementPanel creatorId={D.creatorId} ledger={isNew ? [] : D.ledger} />
        </div>

        <div className="space-y-6">
          <VerificationPanel app={app} />
          {!isNew && (
            <Panel title="Grow your career" hint="Small things that make a big difference.">
              <Checklist items={D.career} />
            </Panel>
          )}
          {!isNew && (
            <Panel title="Top supporters" hint="Fans who tipped or bought your music this month.">
              <ul className="space-y-3">
                {D.supporters.map((f) => (
                  <li key={f.name} className="flex items-center justify-between gap-3">
                    <div><p className="text-sm font-medium">{f.name}</p><p className="text-xs text-mist">{f.note}</p></div>
                    <span className="font-mono text-sm text-amber">{fmtEur(f.amount)}</span>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
          <PayoutPanel state={sp.payouts} />
        </div>
      </div>

      <div id="upload" className="scroll-mt-24 max-w-2xl">
        <UploadForm />
      </div>
    </div>
  );
}
