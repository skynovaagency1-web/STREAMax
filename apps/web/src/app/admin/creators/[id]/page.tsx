import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ACTION_LABEL, actionsFor, checklistFor, verificationProgress, type CreatorDocument } from "@davimax/core/creators";
import { AdminGate } from "@/components/dash/AdminGate";
import { CreatorAvatar } from "@/components/dash/CreatorRow";
import { Panel, Pill, ProgressBar, StatusPill, Checklist, fmtDate, fmtEur, fmtNum } from "@/components/dash/ui";
import { getApplication } from "@/lib/creators";
import { ROUTE_INFO, TAX_PAPERWORK, countryInfo } from "@davimax/core/countries";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const app = await getApplication((await params).id);
  return { title: app?.name ?? "Creator" };
}

const DOC_TONE: Record<CreatorDocument["state"], ["ok" | "wait" | "bad", string]> = {
  ok: ["ok", "Checked"],
  to_check: ["wait", "To check"],
  rejected: ["bad", "Not accepted"],
};
const DOC_TAG: Record<CreatorDocument["kind"], string> = { id: "ID", rights: "Rights", contract: "Deal", media: "File", company: "Co.", other: "Doc" };
const CONTENT_TONE = { approved: ["ok", "Live"], pending: ["wait", "In moderation"], draft: ["wait", "Draft"], rejected: ["bad", "Rejected"] } as const;
const DANGER = new Set(["reject", "suspend"]);

/** One creator: everything the team needs to decide, and the buttons to decide it. */
export default async function CreatorPage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ demo?: string; error?: string; saved?: string }>;
}) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const app = await getApplication(id);
  if (!app) notFound();
  const p = verificationProgress(app);
  const checks = checklistFor(app);
  const actions = actionsFor(app.status);

  return (
    <AdminGate>
      <Link href={`/admin/creators?kind=${app.kind}`} className="text-sm text-mist hover:text-white">← {app.kind === "artist" ? "Music artists" : "Filmmakers"}</Link>

      {sp.demo && <p className="rounded-2xl border border-white/15 bg-white/5 px-4 py-3 text-sm">Demo mode: that decision wasn&apos;t saved. It will be once Supabase is connected.</p>}
      {sp.error && <p className="rounded-2xl border border-[#c98b7a]/40 bg-[#c98b7a]/10 px-4 py-3 text-sm">{sp.error}</p>}
      {sp.saved && <p className="rounded-2xl border border-[#a9b89a]/40 bg-[#a9b89a]/10 px-4 py-3 text-sm">Saved.</p>}

      <section className="glass flex flex-wrap items-center gap-5 rounded-card p-6">
        <CreatorAvatar app={app} size="h-20 w-20 text-3xl" />
        <div className="min-w-0 flex-1">
          <p className="label">{app.kind === "artist" ? "Music artist" : "Filmmaker"}</p>
          <h1 className="font-display text-4xl font-semibold">{app.name}</h1>
          <p className="text-sm text-mist">{app.legalName} · {app.email} · {app.city}, {app.country} · applied {fmtDate(app.appliedAt)}</p>
        </div>
        <div className="w-full space-y-3 sm:w-64">
          <StatusPill status={app.status} />
          <ProgressBar percent={p.percent} label={`${p.done} of ${p.total} checks done`} />
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.35fr_1fr]">
        <div className="space-y-6">
          <Panel title="Verification checklist" hint="Tick each item once you have checked it. Required items must be done before verifying."
            action={<Link href="/admin/verification" className="text-sm text-mist hover:text-white">What counts as proof →</Link>}>
            <Checklist
              items={checks}
              toggle={(checkId, done) => (
                <form action="/api/admin/creators" method="post">
                  <input type="hidden" name="id" value={app.id} />
                  <input type="hidden" name="check" value={checkId} />
                  <input type="hidden" name="done" value={String(!done)} />
                  <button className="btn rounded-full border border-white/20 px-3 py-1 text-xs text-mist hover:text-white">{done ? "Undo" : "Mark checked"}</button>
                </form>
              )}
            />
          </Panel>

          <Panel title="Documents" hint="ID, rights and contracts the creator uploaded.">
            {app.documents.length === 0 ? <p className="text-mist">No documents yet.</p> : (
              <ul className="divide-y divide-white/10">
                {app.documents.map((d) => (
                  <li key={d.name} className="flex flex-wrap items-center gap-3 py-3">
                    <span aria-hidden className="grid h-9 w-12 place-items-center rounded-xl bg-white/5 font-mono text-[9px] uppercase text-mist">{DOC_TAG[d.kind]}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{d.name}</p>
                      <p className="font-mono text-[11px] text-mist">{fmtDate(d.uploadedAt)}</p>
                    </div>
                    <Pill tone={DOC_TONE[d.state][0]}>{DOC_TONE[d.state][1]}</Pill>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title={app.kind === "artist" ? "Music" : "Films and series"}>
            {app.content.length === 0 ? <p className="text-mist">Nothing uploaded yet.</p> : (
              <ul className="divide-y divide-white/10">
                {app.content.map((c) => (
                  <li key={c.title} className="flex items-center gap-3 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">{c.title}</p>
                      <p className="text-xs text-mist capitalize">{c.kind}{c.rating ? ` · rated ${c.rating === "TP" ? "Tous publics" : `-${c.rating}`}` : ""}</p>
                    </div>
                    <Pill tone={CONTENT_TONE[c.state][0]}>{CONTENT_TONE[c.state][1]}</Pill>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Decision">
            {app.flags.length > 0 && (
              <ul className="mb-4 space-y-2">
                {app.flags.map((f) => <li key={f} className="rounded-xl border border-[#d9b27c]/30 bg-[#d9b27c]/10 px-3 py-2 text-sm">! {f}</li>)}
              </ul>
            )}
            {!p.canVerify && (
              <p className="mb-4 text-sm text-mist">Still to check before verifying: <span className="text-white">{p.missingRequired.map((c) => c.label).join(", ")}</span>.</p>
            )}
            <form action="/api/admin/creators" method="post" className="space-y-3">
              <input type="hidden" name="id" value={app.id} />
              <textarea name="note" rows={3} placeholder="Message or reason (saved in the history, and sent to the creator for changes or rejection)"
                className="w-full rounded-2xl border border-white/15 bg-white/5 px-4 py-3 text-sm placeholder:text-mist/70 focus:border-white/40 focus:outline-none" />
              <div className="flex flex-wrap gap-2">
                {actions.map((a) => (
                  <button key={a} name="action" value={a}
                    disabled={(a === "verify" || a === "reinstate") && !p.canVerify}
                    className={`btn rounded-full px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-40 ${
                      a === "verify" || a === "reinstate" ? "brand-gradient text-on-accent" : DANGER.has(a) ? "border border-[#c98b7a]/50 text-[#e8b9ab]" : "border border-white/20"
                    }`}>
                    {ACTION_LABEL[a]}
                  </button>
                ))}
                <button name="note_only" value="1" className="btn rounded-full px-4 py-2 text-sm text-mist hover:text-white">Add note only</button>
              </div>
            </form>
          </Panel>

          {(() => {
            const c = countryInfo(app.country);
            return (
              <Panel title={`Tax and payouts · ${app.country}`}>
                <p className="text-sm"><span className="font-semibold">{ROUTE_INFO[c.route].label}</span>{c.code !== "XX" && <span className="text-mist"> · paid in {c.currency}</span>}</p>
                <p className="mt-1 text-xs text-mist">{ROUTE_INFO[c.route].help}</p>
                <p className="label mt-4 !text-mist">Ask for</p>
                <ul className="mt-1.5 space-y-1 text-sm">
                  <li>Tax number: <span className="text-mist">{c.taxId}</span></li>
                  {TAX_PAPERWORK[c.zone].map((p) => <li key={p} className="text-mist">· {p}</li>)}
                </ul>
                <Link href="/admin/payouts" className="mt-4 inline-block text-sm text-mist hover:text-white">Work out their payout →</Link>
              </Panel>
            );
          })()}

          <Panel title="Profile">
            <p className="text-sm">{app.bio || <span className="text-mist">No bio yet.</span>}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {app.genres.map((g) => <span key={g} className="rounded-full bg-white/5 px-2.5 py-0.5 text-xs text-mist">{g}</span>)}
            </div>
            {app.links.length > 0 && (
              <ul className="mt-3 flex flex-wrap gap-3 text-sm">
                {app.links.map((l) => <li key={l.url}><a href={l.url} target="_blank" rel="noreferrer noopener" className="underline decoration-white/30 underline-offset-4 hover:decoration-white">{l.label} ↗</a></li>)}
              </ul>
            )}
            <dl className="mt-5 grid grid-cols-3 gap-3 border-t border-white/10 pt-4">
              <div><dt className="label !text-mist">Followers</dt><dd className="font-display text-xl font-semibold">{fmtNum(app.stats.followers)}</dd></div>
              <div><dt className="label !text-mist">{app.kind === "artist" ? "Plays" : "Views"} 30d</dt><dd className="font-display text-xl font-semibold">{fmtNum(app.stats.plays30d)}</dd></div>
              <div><dt className="label !text-mist">Earned 30d</dt><dd className="font-display text-xl font-semibold">{fmtEur(app.stats.earnings30dCents)}</dd></div>
            </dl>
          </Panel>

          <Panel title="History">
            {app.notes.length === 0 ? <p className="text-mist">No notes yet.</p> : (
              <ol className="space-y-3">
                {app.notes.map((n, i) => (
                  <li key={i} className="border-l border-white/15 pl-3">
                    <p className="text-sm">{n.text}</p>
                    <p className="font-mono text-[11px] text-mist">{n.by} · {fmtDate(n.at)}</p>
                  </li>
                ))}
              </ol>
            )}
          </Panel>
        </div>
      </div>
    </AdminGate>
  );
}
