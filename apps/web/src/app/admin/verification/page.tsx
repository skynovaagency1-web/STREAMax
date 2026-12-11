import Link from "next/link";
import type { Metadata } from "next";
import {
  ACCEPTED_PROOF,
  CHECKS,
  CHECK_GROUP,
  PROOF_GROUPS,
  groupProgress,
  verificationProgress,
  type CreatorKind,
  type ProofGroup,
} from "@davimax/core/creators";
import { ROUTE_INFO, TAX_PAPERWORK, countryInfo } from "@davimax/core/countries";
import { AdminGate } from "@/components/dash/AdminGate";
import { CreatorAvatar } from "@/components/dash/CreatorRow";
import { Panel, Pill, StatTile, StatusPill } from "@/components/dash/ui";
import { listApplications } from "@/lib/creators";

export const metadata: Metadata = { title: "Verification" };
export const dynamic = "force-dynamic";

const KINDS: [CreatorKind | "", string][] = [["", "Everyone"], ["artist", "Music artists"], ["filmmaker", "Filmmakers"]];

/** Admin tool: what Davimaxx needs to verify a creator, and who is still missing what. */
export default async function VerificationPage({ searchParams }: { searchParams: Promise<{ kind?: string }> }) {
  const sp = await searchParams;
  const kind: CreatorKind | "" = sp.kind === "artist" || sp.kind === "filmmaker" ? sp.kind : "";
  const all = await listApplications();
  const list = all.filter((a) => !kind || a.kind === kind);
  const open = list.filter((a) => a.status !== "rejected");
  const missing = (g: ProofGroup) => open.filter((a) => groupProgress(a).some((p) => p.group === g && p.missingRequired > 0)).length;
  const ready = open.filter((a) => a.status !== "verified" && verificationProgress(a).canVerify).length;
  const chip = (on: boolean) => `rounded-full px-3 py-1.5 text-sm transition ${on ? "bg-white/12 text-white ring-1 ring-white/15" : "text-mist hover:text-white"}`;
  const kinds: CreatorKind[] = kind ? [kind] : ["artist", "filmmaker"];

  return (
    <AdminGate>
      <div>
        <p className="label">Trust</p>
        <h1 className="font-display mt-1 text-4xl font-semibold sm:text-5xl">Verification</h1>
        <p className="mt-2 max-w-2xl text-mist">
          Everything Davimaxx needs to prove a creator is real, owns their work and can be paid. See who is missing what, then open a
          creator to tick off their checks.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {KINDS.map(([k, label]) => <Link key={k} href={k ? `/admin/verification?kind=${k}` : "/admin/verification"} className={chip(kind === k)}>{label}</Link>)}
      </div>

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-5">
        <StatTile label="Ready to verify" value={String(ready)} sub="All required checks done" accent />
        {PROOF_GROUPS.map((g) => <StatTile key={g.id} label={`Missing: ${g.label.toLowerCase()}`} value={String(missing(g.id))} sub="Creators with a required check open" />)}
      </div>

      <Panel title="Who is missing what" hint="Each column is one part of the proof. Green means every check in it is done.">
        <div className="-mx-2 overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="text-xs text-mist">
              <tr className="border-b border-white/10">
                <th className="px-2 py-2 font-medium">Creator</th>
                <th className="px-2 py-2 font-medium">Status</th>
                {PROOF_GROUPS.map((g) => <th key={g.id} className="px-2 py-2 font-medium">{g.label}</th>)}
                <th className="px-2 py-2 font-medium">Paid by</th>
                <th className="px-2 py-2" />
              </tr>
            </thead>
            <tbody>
              {list.map((a) => {
                const gp = groupProgress(a);
                return (
                  <tr key={a.id} className="border-b border-white/5 align-middle">
                    <td className="px-2 py-3">
                      <div className="flex items-center gap-3">
                        <CreatorAvatar app={a} size="h-9 w-9 text-sm" />
                        <div className="min-w-0">
                          <p className="truncate font-medium">{a.name}</p>
                          <p className="text-xs text-mist">{a.kind === "artist" ? "Artist" : "Filmmaker"} · {a.country}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-2 py-3"><StatusPill status={a.status} /></td>
                    {PROOF_GROUPS.map((g) => {
                      const p = gp.find((x) => x.group === g.id);
                      if (!p) return <td key={g.id} className="px-2 py-3 text-mist">–</td>;
                      const tone = p.done === p.total ? "ok" : p.missingRequired > 0 ? "warn" : "wait";
                      return <td key={g.id} className="px-2 py-3"><Pill tone={tone}>{p.done}/{p.total}</Pill></td>;
                    })}
                    <td className="px-2 py-3 text-xs whitespace-nowrap text-mist">{countryInfo(a.country).route === "stripe" ? `Stripe · ${countryInfo(a.country).currency}` : "Bank transfer"}</td>
                    <td className="px-2 py-3 text-right"><Link href={`/admin/creators/${a.id}`} className="whitespace-nowrap text-mist hover:text-white">Open →</Link></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {list.length === 0 && <p className="py-6 text-center text-mist">No creators yet.</p>}
      </Panel>

      <div>
        <h2 className="font-display text-2xl font-semibold">What to ask for</h2>
        <p className="mt-1 text-sm text-mist">The proof we accept for each check. Required checks must be done before a creator can be verified and paid.</p>
      </div>
      <div className="grid gap-6 xl:grid-cols-2">
        {PROOF_GROUPS.map((g) => {
          const checks = kinds.flatMap((k) => CHECKS[k].filter((c) => CHECK_GROUP[c.id] === g.id).map((c) => ({ ...c, k })));
          const unique = checks.filter((c, i) => checks.findIndex((x) => x.id === c.id) === i);
          return (
            <Panel key={g.id} title={g.label} hint={g.why}>
              <ul className="space-y-4">
                {unique.map((c) => {
                  const forKinds = checks.filter((x) => x.id === c.id).map((x) => x.k);
                  return (
                    <li key={c.id} id={`proof-${c.id}`} className="scroll-mt-6">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-medium">{c.label}</p>
                        {c.required ? <Pill tone="warn">Required</Pill> : <Pill tone="wait">Optional</Pill>}
                        {!kind && forKinds.length === 1 && <span className="text-xs text-mist">{forKinds[0] === "artist" ? "♪ artists only" : "▶ filmmakers only"}</span>}
                      </div>
                      <ul className="mt-1.5 space-y-1 text-sm text-mist">
                        {ACCEPTED_PROOF[c.id].map((p) => <li key={p} className="flex gap-2"><span aria-hidden className="text-amber">·</span>{p}</li>)}
                      </ul>
                    </li>
                  );
                })}
              </ul>
            </Panel>
          );
        })}
      </div>
      <Panel title="Creators abroad" hint="What changes when a creator doesn't live in France.">
        <div className="grid gap-6 md:grid-cols-3">
          {(["france", "eu", "outside_eu"] as const).map((z) => (
            <div key={z}>
              <p className="font-medium">{z === "france" ? "Living in France" : z === "eu" ? "Elsewhere in the EU" : "Outside the EU"}</p>
              <ul className="mt-1.5 space-y-1 text-sm text-mist">{TAX_PAPERWORK[z].map((p) => <li key={p} className="flex gap-2"><span aria-hidden className="text-amber">·</span>{p}</li>)}</ul>
            </div>
          ))}
        </div>
        <div className="mt-6 grid gap-4 border-t border-white/10 pt-4 md:grid-cols-2">
          {(["stripe", "manual"] as const).map((r) => (
            <div key={r}>
              <p className="font-medium">{ROUTE_INFO[r].label}</p>
              <p className="mt-1 text-sm text-mist">{ROUTE_INFO[r].help}</p>
            </div>
          ))}
        </div>
        <p className="mt-4 text-xs text-mist">The tax number&apos;s local name for each country is shown on the creator&apos;s page and on the public join form.</p>
      </Panel>
      <p className="text-xs text-mist">
        Personal documents are only kept as long as the law needs (GDPR). Once Stripe payouts are on, Stripe also checks identity and bank details itself.
      </p>
    </AdminGate>
  );
}
