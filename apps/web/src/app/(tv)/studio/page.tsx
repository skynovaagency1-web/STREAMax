import Link from "next/link";
import type { Metadata } from "next";
import { TITLES } from "@davimax/core";
import { UploadForm } from "@/components/UploadForm";
import { StudioSwitch } from "@/components/StudioSwitch";
import { KeyArt } from "@/components/KeyArt";
import { PayoutPanel, StatementPanel, VerificationPanel } from "@/components/dash/CreatorPanels";
import { BarChart, Checklist, Panel, Pill, RankBars, StatTile, fmtEur, fmtNum } from "@/components/dash/ui";
import { myApplication } from "@/lib/creators";
import { FILMMAKER_DEMO as D, demoApplication } from "@/lib/dashboards";

export const metadata: Metadata = { title: "Creator Studio · Films" };
export const dynamic = "force-dynamic";

/** Everything a filmmaker needs on Davimax TV: audience, titles, money, rights and next steps. */
export default async function FilmmakerDashboard({ searchParams }: { searchParams: Promise<{ preview?: string; payouts?: string }> }) {
  const sp = await searchParams;
  const app = (await myApplication()) ?? demoApplication(sp.preview === "new" ? D.newId : D.verifiedId);
  const isNew = app.status !== "verified";
  const totalViews = D.views.reduce((s, d) => s + d.value, 0);
  const earned = D.titles.reduce((s, t) => s + t.earnedCents, 0);
  const n = (v: number) => (isNew ? 0 : v);
  const catalogue = TITLES.filter((t) => t.source.type === "creator" && t.source.creatorId === D.creatorId);

  return (
    <div className="mx-auto max-w-[1400px] space-y-6 px-4 pt-10 pb-24 sm:px-8">
      <StudioSwitch current="film" />
      <section className="glass flex flex-wrap items-end justify-between gap-4 rounded-card p-6">
        <div>
          <p className="label">Filmmaker dashboard</p>
          <h1 className="font-display mt-1 text-4xl font-semibold sm:text-5xl">Bonjour, {app.name.split(" ")[0]}</h1>
          <p className="mt-1 text-mist">{isNew ? "Finish verification to publish your first film." : "Here is how your films did over the last 30 days."}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href={sp.preview === "new" ? "/studio" : "/studio?preview=new"} className="rounded-full border border-white/15 px-3 py-1.5 text-xs text-mist hover:text-white">
            Demo: {sp.preview === "new" ? "see a verified filmmaker" : "see a new filmmaker"}
          </Link>
          <a href="#upload" className="btn brand-gradient rounded-full px-5 py-2.5 text-sm font-semibold text-on-accent">Upload a film</a>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatTile label="Views · 30 days" value={fmtNum(n(totalViews))} sub={isNew ? "—" : "+17% vs previous 30 days"} accent />
        <StatTile label="Minutes watched" value={fmtNum(n(D.minutesWatched))} sub={isNew ? "—" : "Counts toward the subscriber share"} />
        <StatTile label="Watched to the end" value={isNew ? "—" : `${D.completion}%`} sub={isNew ? "—" : "Average completion"} />
        <StatTile label="Earned · 30 days" value={fmtEur(n(earned))} sub={isNew ? "—" : "Your 70% share"} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          {!isNew && (
            <Panel title="Views per day" hint="Last 30 days. The Sunday Jollof trailer went into the TV hero on 23 Nov.">
              <BarChart data={D.views} unit="views" />
            </Panel>
          )}
          <Panel title="Your titles" hint="Views, watch time and earnings for each film or series.">
            {isNew ? (
              <ul className="divide-y divide-white/10">
                {app.content.map((c) => (
                  <li key={c.title} className="flex items-center justify-between gap-3 py-3">
                    <div><p className="font-medium">{c.title}</p><p className="text-xs text-mist capitalize">{c.kind}{c.rating ? ` · rated ${c.rating === "TP" ? "Tous publics" : `-${c.rating}`}` : ""}</p></div>
                    <Pill tone={c.state === "approved" ? "ok" : c.state === "rejected" ? "bad" : "wait"}>{c.state === "approved" ? "Approved" : c.state === "pending" ? "In moderation" : c.state}</Pill>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[620px] text-left text-sm">
                  <thead className="text-mist">
                    <tr className="border-b border-white/10">
                      <th className="py-2 font-medium">Title</th><th className="py-2 text-right font-medium">Views</th>
                      <th className="py-2 text-right font-medium">Minutes</th><th className="py-2 text-right font-medium">Completion</th>
                      <th className="py-2 text-right font-medium">You earned</th><th className="py-2 text-right font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {D.titles.map((t) => {
                      const art = catalogue.find((c) => c.name === t.title);
                      return (
                        <tr key={t.title} className="border-b border-white/5">
                          <td className="py-3">
                            <div className="flex items-center gap-3">
                              {art ? <KeyArt title={art} showName={false} className="aspect-[2/3] w-9 shrink-0 rounded-md" /> : <span className="aspect-[2/3] w-9 shrink-0 rounded-md bg-white/10" />}
                              <div><p className="font-medium">{t.title}</p><p className="text-xs text-mist">{t.kind} · {t.rating === "TP" ? "Tous publics" : `-${t.rating}`}</p></div>
                            </div>
                          </td>
                          <td className="py-3 text-right">{fmtNum(t.views)}</td>
                          <td className="py-3 text-right text-mist">{fmtNum(t.minutes)}</td>
                          <td className="py-3 text-right font-mono text-xs">{t.completion ? `${t.completion}%` : "—"}</td>
                          <td className="py-3 text-right font-semibold text-amber">{fmtEur(t.earnedCents)}</td>
                          <td className="py-3 text-right"><Pill tone={t.state === "Live" ? "ok" : "wait"}>{t.state}</Pill></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
          {!isNew && (
            <div className="grid gap-6 md:grid-cols-2">
              <Panel title="Where your viewers are"><RankBars rows={D.countries} /></Panel>
              <Panel title="What they watch on"><RankBars rows={D.devices} format={(v) => `${v}%`} /></Panel>
            </div>
          )}
          <StatementPanel creatorId={D.creatorId} ledger={isNew ? [] : D.ledger} />
        </div>

        <div className="space-y-6">
          <VerificationPanel app={app} />
          {!isNew && (
            <Panel title="Grow your career" hint="What helps films get watched, and what bigger deals will ask for.">
              <Checklist items={D.career} />
            </Panel>
          )}
          <Panel title="Rights and documents" hint="Keep these up to date: we ask for them when a title is reported.">
            <ul className="divide-y divide-white/10">
              {app.documents.map((d) => (
                <li key={d.name} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span className="min-w-0 truncate">{d.name}</span>
                  <Pill tone={d.state === "ok" ? "ok" : d.state === "rejected" ? "bad" : "wait"}>{d.state === "ok" ? "Checked" : d.state === "rejected" ? "Not accepted" : "To check"}</Pill>
                </li>
              ))}
            </ul>
          </Panel>
          <PayoutPanel state={sp.payouts} />
        </div>
      </div>

      <div id="upload" className="scroll-mt-24 max-w-2xl">
        <UploadForm defaultKind="film" />
      </div>
    </div>
  );
}
