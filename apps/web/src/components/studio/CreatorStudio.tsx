import Link from "next/link";
import { CREATOR_SHARE, PLAYLISTS, ALBUMS } from "@davimax/core";
import { PayoutPanel, StatementPanel, VerificationPanel } from "@/components/dash/CreatorPanels";
import { BarChart, Checklist, Panel, Pill, RankBars, fmtDate, fmtEur, fmtNum } from "@/components/dash/ui";
import { ARTIST_DEMO as A, FILMMAKER_DEMO as F, STUDIO_DEMO as S, demoApplication, type StudioItem } from "@/lib/dashboards";
import { musicLink, productHome } from "@/lib/links";
import { CrossLink, Glyph, NewReleaseButton, SyncOptIn, UseInFilm } from "./StudioClient";
import type { CreatorApplication } from "@davimax/core";

/*
 * The shared Davimax Creator Studio. One frame for films and music:
 * a top bar with the TV | Music workspace pill, "+ New release" and the payout status,
 * a left sidebar (Overview, Catalog, Analytics, Sync & Licensing, Earnings),
 * and content that adapts to the workspace while money stays in one 70% ledger.
 * Demo data until uploads, plays and earnings are read from Supabase.
 */

export type StudioMode = "tv" | "music";
export type StudioTab = "overview" | "catalog" | "analytics" | "sync" | "earnings";

const TABS: { id: StudioTab; label: string; icon: string }[] = [
  { id: "overview", label: "Overview", icon: "M3 13h8V3H3zm10 8h8V11h-8zM3 21h8v-6H3zm10-10h8V3h-8z" },
  { id: "catalog", label: "Catalog", icon: "M4 5h16v14H4zM4 9h16M9 9v10" },
  { id: "analytics", label: "Analytics", icon: "M4 20V10m6 10V4m6 16v-7m4 7H2" },
  { id: "sync", label: "Sync & Licensing", icon: "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" },
  { id: "earnings", label: "Earnings & Payouts", icon: "M12 3v18M17 7H9.5a3 3 0 0 0 0 6h5a3 3 0 0 1 0 6H6" },
];
const FILM_ICON = "M3 6h18v12H3zM8 21h8";
const MUSIC_ICON = "M9 18V5l11-2v13M9 18a3 3 0 1 1-3-3 3 3 0 0 1 3 3zm11-2a3 3 0 1 1-3-3 3 3 0 0 1 3 3z";

export const isStudioTab = (t: unknown): t is StudioTab => TABS.some((x) => x.id === t);

/** Where a tab lives in each workspace (the TV studio and the Music studio may be on different domains). */
function hrefFor(mode: StudioMode, tab: StudioTab, preview?: string) {
  const q = new URLSearchParams();
  if (tab !== "overview") q.set("tab", tab);
  if (preview) q.set("preview", preview);
  const qs = q.toString() ? `?${q}` : "";
  return mode === "tv" ? `${productHome("tv").replace(/\/$/, "")}/studio${qs}` : musicLink(`/studio${qs}`);
}
const localHref = (mode: StudioMode, tab: StudioTab, preview?: string) => {
  const q = new URLSearchParams();
  if (tab !== "overview") q.set("tab", tab);
  if (preview) q.set("preview", preview);
  return `${mode === "tv" ? "/studio" : "/music/studio"}${q.toString() ? `?${q}` : ""}`;
};

const tone = (s: StudioItem["status"]) => (s === "Live" ? "ok" : s === "Draft" ? "wait" : "warn");

function Art({ item, className }: { item: StudioItem; className: string }) {
  return (
    <span
      className={`grid shrink-0 place-items-end overflow-hidden ring-1 ring-white/15 ${className}`}
      style={{ background: `linear-gradient(150deg, ${item.artFrom}, ${item.artTo})` }}
      aria-hidden
    >
      <span className="w-full bg-black/30 px-1 py-0.5 text-center font-mono text-[7px] tracking-wider text-[#f2e6d8] uppercase">{item.format}</span>
    </span>
  );
}

export function CreatorStudio({ mode, tab, preview, payouts }: { mode: StudioMode; tab: StudioTab; preview?: string; payouts?: string }) {
  const app: CreatorApplication = demoApplication(mode === "tv" ? (preview === "new" ? F.newId : F.verifiedId) : preview === "new" ? A.newId : A.verifiedId);
  const isNew = app.status !== "verified";
  const zero = (n: number) => (isNew ? 0 : n);

  const items = isNew ? [] : S.items;
  const mine = items.filter((i) => i.mode === mode);
  const tvNet = items.filter((i) => i.mode === "tv").reduce((s, i) => s + i.netCents, 0);
  const musicNet = items.filter((i) => i.mode === "music").reduce((s, i) => s + i.netCents, 0);
  const totalNet = tvNet + musicNet;
  const pct = (n: number) => (totalNet ? Math.round((n / totalNet) * 100) : 0);
  const live = mine.filter((i) => i.status === "Live").length;
  const pending = mine.length - live;
  const recent = [...mine].sort((a, b) => b.uploaded.localeCompare(a.uploaded)).slice(0, 3);
  const myFilms = S.items.filter((i) => i.mode === "tv").map((i) => i.title);
  const soundtracks = [...S.items.filter((i) => i.mode === "music").map((i) => i.title), ...PLAYLISTS.map((p) => `${p.name} (playlist)`), ...ALBUMS.map((a) => a.title)];
  const chart = mode === "tv" ? F.views.map((d) => ({ label: d.label, value: Math.round(d.value * 0.55) })) : A.streams;
  const watchHours = Math.round(F.minutesWatched / 60);
  const streams = A.streams.reduce((s, d) => s + d.value, 0);

  const kpis =
    mode === "tv"
      ? [
          { label: "Watch time · 30 days", value: `${fmtNum(zero(watchHours))} h`, sub: isNew ? "—" : "+17% vs previous 30 days" },
          { label: "Unique viewers", value: fmtNum(zero(Math.round(F.views.reduce((s, d) => s + d.value, 0) * 0.62))), sub: isNew ? "—" : `${fmtNum(F.followersNew)} new followers` },
        ]
      : [
          { label: "Streams · 30 days", value: fmtNum(zero(streams)), sub: isNew ? "—" : "+21% vs previous 30 days" },
          { label: "Monthly listeners", value: fmtNum(zero(A.listeners)), sub: isNew ? "—" : `+${A.listenersChange}%` },
        ];

  return (
    <div className="mx-auto max-w-[1400px] px-4 pt-6 pb-24 sm:px-8">
      {/* ---------- Top bar ---------- */}
      <div className="glass flex flex-wrap items-center gap-3 rounded-[24px] px-4 py-3 sm:px-5">
        <div className="mr-2">
          <p className="font-display text-xl leading-none font-semibold">Davimax <span className="font-mono text-[11px] tracking-[0.2em] uppercase">Creator Studio</span></p>
        </div>
        <div role="group" aria-label="Workspace" className="flex rounded-full bg-black/35 p-1 ring-1 ring-[#cdb69e]/35">
          {(["tv", "music"] as const).map((m) => {
            const on = m === mode;
            const cls = `flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-semibold transition ${on ? "bg-[#e3d3c1] text-[#221b17]" : "text-[#e3d3c1]/75 hover:text-[#f2e6d8]"}`;
            const body = (
              <>
                <Glyph d={m === "tv" ? FILM_ICON : MUSIC_ICON} className="h-4 w-4" />
                {m === "tv" ? "TV / Film" : "Music / Audio"}
              </>
            );
            return on ? (
              <span key={m} aria-current="page" className={cls}>{body}</span>
            ) : (
              <a key={m} href={hrefFor(m, tab, preview)} className={cls}>{body}</a>
            );
          })}
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <Link href={localHref(mode, tab, preview === "new" ? undefined : "new")} className="hidden rounded-full border border-white/15 px-3 py-1.5 text-xs text-mist hover:text-white lg:inline-block">
            Demo: {preview === "new" ? "verified creator" : "new creator"}
          </Link>
          <Link href={localHref(mode, "earnings", preview)} className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs ring-1 ring-white/15 hover:bg-white/5" title="Payout status">
            <span className={`h-2 w-2 rounded-full ${isNew ? "bg-[#d9b27c]" : "bg-[#a9b89a]"}`} />
            {isNew ? "Payouts: verify account" : `Next payout ${fmtDate(S.nextPayout)}`}
          </Link>
          <NewReleaseButton mode={mode} soundtracks={soundtracks} films={myFilms} />
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[230px_minmax(0,1fr)]">
        {/* ---------- Sidebar ---------- */}
        <nav aria-label="Creator Studio" className="glass self-start rounded-[24px] p-2 lg:sticky lg:top-24">
          <ul className="no-scrollbar flex gap-1 overflow-x-auto lg:block lg:space-y-1">
            {TABS.map((t) => {
              const on = t.id === tab;
              return (
                <li key={t.id} className="shrink-0">
                  <Link
                    href={localHref(mode, t.id, preview)}
                    aria-current={on ? "page" : undefined}
                    className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm whitespace-nowrap transition ${on ? "liquid font-semibold" : "text-mist hover:bg-white/5 hover:text-white"}`}
                  >
                    <Glyph d={t.icon} />
                    {t.label}
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="mt-3 hidden border-t border-white/10 px-3 pt-3 pb-1 text-xs text-mist lg:block">
            <p className="font-medium text-[#f2e6d8]">{isNew ? app.name : S.name}</p>
            <p>{mode === "tv" ? "Filmmaker" : "Artist & composer"} · keeps {Math.round(CREATOR_SHARE * 100)}%</p>
          </div>
        </nav>

        {/* ---------- Content ---------- */}
        <div className="min-w-0 space-y-5">
          {isNew && <VerificationPanel app={app} />}

          {tab === "overview" && (
            <>
              <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
                <Kpi accent label="Total earnings · 70% share" value={fmtEur(totalNet)} sub={totalNet ? `${pct(tvNet)}% TV · ${pct(musicNet)}% Music` : "Starts with your first release"} />
                {kpis.map((k) => <Kpi key={k.label} {...k} />)}
                <Kpi label="Catalog status" value={`${live} live`} sub={`${pending} pending review or scheduled`} />
              </div>
              <div className="grid gap-5 xl:grid-cols-[minmax(0,65fr)_minmax(0,35fr)]">
                <Panel title={mode === "tv" ? "Watch time per day" : "Streams per day"} hint="Last 30 days.">
                  {isNew ? <p className="text-sm text-mist">Your chart starts the day your first release goes live.</p> : <BarChart data={chart} unit={mode === "tv" ? "hours" : "streams"} />}
                </Panel>
                <Panel title="Recent uploads" action={<Link href={localHref(mode, "catalog", preview)} className="text-xs text-mist hover:text-white">Catalog →</Link>}>
                  {recent.length ? (
                    <ul className="space-y-3">
                      {recent.map((i) => (
                        <li key={i.id} className="flex items-center gap-3">
                          <Art item={i} className={mode === "tv" ? "aspect-[2/3] w-10 rounded-lg" : "aspect-square w-12 rounded-lg"} />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium">{i.title}</p>
                            <p className="text-xs text-mist">{i.format} · {fmtDate(i.uploaded)}</p>
                          </div>
                          <Pill tone={tone(i.status)}>{i.status === "In moderation" || i.status === "Scheduled" ? "Processing" : i.status}</Pill>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-mist">Nothing yet. Use “New release” to upload your first {mode === "tv" ? "film" : "track"}.</p>
                  )}
                </Panel>
              </div>
              <CrossPromo mode={mode} preview={preview} />
            </>
          )}

          {tab === "catalog" && (
            <Panel
              title={mode === "tv" ? "Films & series" : "Releases & tracks"}
              hint={mode === "tv" ? "Films stand alone; series open into seasons and episodes." : "Singles, EPs and albums open into their tracklist."}
            >
              {mine.length ? (
                <ul className="divide-y divide-white/10">
                  {mine.map((i) => (
                    <li key={i.id} className="py-3">
                      <div className="flex flex-wrap items-center gap-4">
                        <Art item={i} className={mode === "tv" ? "aspect-[2/3] w-14 rounded-xl" : "aspect-square w-16 rounded-xl"} />
                        <div className="min-w-0 flex-1">
                          <p className="font-medium">{i.title}</p>
                          <p className="text-xs text-mist">{i.structure} · uploaded {fmtDate(i.uploaded)}</p>
                          <div className="mt-1.5 flex flex-wrap gap-1">
                            {i.monetization.map((m) => (
                              <span key={m} className="rounded-full bg-white/10 px-2 py-0.5 font-mono text-[10px] text-[#ecdcc8]">{m}</span>
                            ))}
                          </div>
                        </div>
                        <Pill tone={tone(i.status)}>{i.status}</Pill>
                        <CrossLink
                          itemId={i.id}
                          mode={mode}
                          options={mode === "tv" ? soundtracks : myFilms}
                          initial={i.id === "harbour-lights" ? "Harbour Lights (Original Score)" : i.id === "harbour-score" ? "Harbour Lights" : undefined}
                        />
                      </div>
                      {i.children && (
                        <details className="mt-2 ml-[72px] text-xs text-mist">
                          <summary className="cursor-pointer hover:text-white">{mode === "tv" ? "Seasons & episodes" : "Tracklist"} ({i.children.length})</summary>
                          <ol className="mt-1 grid gap-x-6 sm:grid-cols-2">
                            {i.children.map((c, k) => <li key={c}>{String(k + 1).padStart(2, "0")} · {c}</li>)}
                          </ol>
                        </details>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-mist">No releases yet. <a href="#new-release" className="underline">Start a new release</a>.</p>
              )}
            </Panel>
          )}

          {tab === "analytics" && (
            isNew ? (
              <Panel title="Analytics"><p className="text-sm text-mist">Numbers show up once your first release is live.</p></Panel>
            ) : mode === "tv" ? (
              <>
                <Panel title="Views per day" hint="Last 30 days. Sunday Jollof went into the TV hero on 23 Nov."><BarChart data={F.views} unit="views" /></Panel>
                <div className="grid gap-5 md:grid-cols-3">
                  <Kpi label="Minutes watched" value={fmtNum(F.minutesWatched)} sub="Counts toward the subscriber share" />
                  <Kpi label="Watched to the end" value={`${F.completion}%`} sub="Average completion" />
                  <Kpi label="Followers" value={fmtNum(F.followers)} sub={`+${F.followersNew} this month`} />
                </div>
                <div className="grid gap-5 md:grid-cols-2">
                  <Panel title="Where your viewers are"><RankBars rows={F.countries} /></Panel>
                  <Panel title="What they watch on"><RankBars rows={F.devices} format={(v) => `${v}%`} /></Panel>
                </div>
                <Panel title="Grow your audience"><Checklist items={F.career} /></Panel>
              </>
            ) : (
              <>
                <Panel title="Streams per day" hint="Last 30 days. Gymnopédie No. 1 came out on 26 Nov."><BarChart data={A.streams} unit="streams" /></Panel>
                <Panel title="Top tracks">
                  <ol className="divide-y divide-white/10">
                    {A.topTracks.map((t, k) => (
                      <li key={t.title} className="flex items-center gap-3 py-2.5 text-sm">
                        <span className="w-5 font-mono text-xs text-mist">{k + 1}</span>
                        <span className="min-w-0 flex-1"><span className="block truncate font-medium">{t.title}</span><span className="text-xs text-mist">{t.release}</span></span>
                        <span>{fmtNum(t.plays)}</span>
                        <span className="w-16 text-right font-mono text-xs">{t.change > 0 ? `▲ ${t.change}%` : `▼ ${-t.change}%`}</span>
                      </li>
                    ))}
                  </ol>
                </Panel>
                <div className="grid gap-5 md:grid-cols-2">
                  <Panel title="Where your listeners are"><RankBars rows={A.cities} /></Panel>
                  <Panel title="How they find you"><RankBars rows={A.sources} format={(n) => `${n}%`} /></Panel>
                </div>
                <Panel title="Grow your career"><Checklist items={A.career} /></Panel>
              </>
            )
          )}

          {tab === "sync" && (
            mode === "tv" ? (
              <Panel title="Need a score?" hint="Tracks Davimax artists made available for films. When your film uses one, its creator 70% is split automatically with the composer.">
                <ul className="divide-y divide-white/10">
                  {S.syncLibrary.map((t) => (
                    <li key={t.id} className="flex flex-wrap items-center gap-3 py-3">
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/10"><Glyph d={MUSIC_ICON} className="h-4 w-4" /></span>
                      <div className="min-w-0 flex-1">
                        <p className="font-medium">{t.title}</p>
                        <p className="text-xs text-mist">{t.artist} · {t.mood} · {t.length}</p>
                      </div>
                      <span className="font-mono text-xs text-mist">Composer {t.composerPct}% · you {100 - t.composerPct}%</span>
                      <UseInFilm trackTitle={t.title} films={myFilms} />
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-xs text-mist">More in the <a href={musicLink("/playlist/cinema-scores")} className="underline">Cinema Scores</a> playlist on Davimax Music.</p>
              </Panel>
            ) : (
              <Panel title="Offer your tracks to Davimax filmmakers" hint="Switch a track on and choose your share. When a film uses it, you get that part of the film's creator 70%, every month.">
                {isNew ? (
                  <p className="text-sm text-mist">Once your first release is live you can offer its tracks here.</p>
                ) : (
                  <SyncOptIn tracks={S.items.filter((i) => i.mode === "music").flatMap((i) => (i.children ?? [i.title]).map((c) => ({ id: `${i.id}:${c}`, title: c, release: i.title })))} />
                )}
              </Panel>
            )
          )}

          {tab === "earnings" && (
            <>
              <div className="grid gap-4 sm:grid-cols-3">
                <Kpi accent label="Balance · December" value={fmtEur(totalNet)} sub={`Your ${Math.round(CREATOR_SHARE * 100)}% of every title`} />
                <Kpi label="Next payout" value={fmtDate(S.nextPayout)} sub="Monthly, from €20" />
                <Kpi label="Payout account" value={isNew ? "Not set" : "Stripe · IBAN ••42"} sub={isNew ? "Verify your account first" : "Connected"} />
              </div>
              <Panel title="Itemised earnings" hint="Films and music in one ledger. Ads, subscriptions, rentals, sales and tips, before and after the split.">
                {items.length ? (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[560px] text-left text-sm">
                      <thead className="text-mist">
                        <tr className="border-b border-white/10">
                          <th className="py-2 font-medium">Title</th>
                          <th className="py-2 font-medium">Earned from</th>
                          <th className="py-2 text-right font-medium">Revenue</th>
                          <th className="py-2 text-right font-medium">You (70%)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {items.map((i) => (
                          <tr key={i.id} className="border-b border-white/5">
                            <td className="py-2.5">
                              <span className="flex items-center gap-2">
                                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white/10" title={i.mode === "tv" ? "Davimax TV" : "Davimax Music"}>
                                  <Glyph d={i.mode === "tv" ? FILM_ICON : MUSIC_ICON} className="h-3.5 w-3.5" />
                                </span>
                                <span className="font-medium">{i.title}</span>
                              </span>
                            </td>
                            <td className="py-2.5 text-xs text-mist">{i.grossCents ? i.monetization.join(" · ") : i.status}</td>
                            <td className="py-2.5 text-right text-mist">{fmtEur(i.grossCents)}</td>
                            <td className="py-2.5 text-right font-semibold text-amber">{fmtEur(i.netCents)}</td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr className="font-semibold">
                          <td className="py-3">Total · payout {fmtDate(S.nextPayout)}</td>
                          <td />
                          <td className="py-3 text-right text-mist">{fmtEur(items.reduce((s, i) => s + i.grossCents, 0))}</td>
                          <td className="py-3 text-right text-amber">{fmtEur(totalNet)}</td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                ) : (
                  <p className="text-sm text-mist">Your earnings appear here once a release is live.</p>
                )}
              </Panel>
              <div className="grid gap-5 xl:grid-cols-2">
                <StatementPanel creatorId={mode === "tv" ? F.creatorId : A.creatorId} ledger={isNew ? [] : mode === "tv" ? F.ledger : A.ledger} />
                <PayoutPanel state={payouts} />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function Kpi({ label, value, sub, accent }: { label: string; value: string; sub?: string; accent?: boolean }) {
  return (
    <div className={`glass rounded-card p-5 ${accent ? "ring-1 ring-amber/50" : ""}`}>
      <p className="label !text-mist">{label}</p>
      <p className={`font-display mt-2 text-2xl font-semibold sm:text-3xl ${accent ? "text-brand" : ""}`}>{value}</p>
      {sub && <p className="mt-1 text-xs text-mist">{sub}</p>}
    </div>
  );
}

function CrossPromo({ mode, preview }: { mode: StudioMode; preview?: string }) {
  return (
    <section className="relative overflow-hidden rounded-[24px] p-6 ring-1 ring-[#cdb69e]/30 sm:p-8" style={{ background: "linear-gradient(120deg, rgb(205 182 158 / 0.18), rgb(26 21 17 / 0.6))" }}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="max-w-xl">
          <p className="font-mono text-[10px] tracking-[0.25em] text-mist uppercase">Davimax TV × Davimax Music</p>
          <p className="font-display mt-1 text-2xl font-semibold">
            {mode === "tv" ? "Need a score? Browse tracks Davimax Music artists cleared for films." : "Allow Davimax filmmakers to license your tracks for an automatic revenue split."}
          </p>
        </div>
        <Link href={localHref(mode, "sync", preview)} className="liquid liquid-press rounded-full px-5 py-2.5 text-sm font-semibold">
          {mode === "tv" ? "Browse tracks" : "Choose tracks"}
        </Link>
      </div>
    </section>
  );
}
