import Link from "next/link";
import type { Metadata } from "next";
import { STATUS_INFO, isVerificationStatus, type CreatorKind } from "@davimax/core/creators";
import { AdminGate } from "@/components/dash/AdminGate";
import { CreatorRow } from "@/components/dash/CreatorRow";
import { Panel } from "@/components/dash/ui";
import { listApplications } from "@/lib/creators";

export const metadata: Metadata = { title: "Creators" };
export const dynamic = "force-dynamic";

const KINDS: [CreatorKind | "", string][] = [["", "Everyone"], ["artist", "Music artists"], ["filmmaker", "Filmmakers"]];

export default async function CreatorsPage({ searchParams }: { searchParams: Promise<{ kind?: string; status?: string; q?: string }> }) {
  const sp = await searchParams;
  const kind = sp.kind === "artist" || sp.kind === "filmmaker" ? sp.kind : "";
  const status = isVerificationStatus(sp.status) ? sp.status : "";
  const q = (sp.q ?? "").trim().toLowerCase();
  const all = await listApplications();
  const list = all.filter(
    (a) => (!kind || a.kind === kind) && (!status || a.status === status) &&
      (!q || [a.name, a.legalName, a.email, a.city, a.country, ...a.genres].some((s) => s.toLowerCase().includes(q))),
  );
  const href = (k: string, s: string) => {
    const p = new URLSearchParams();
    if (k) p.set("kind", k);
    if (s) p.set("status", s);
    if (q) p.set("q", q);
    const str = p.toString();
    return `/admin/creators${str ? `?${str}` : ""}`;
  };
  const chip = (on: boolean) => `rounded-full px-3 py-1.5 text-sm transition ${on ? "bg-white/12 text-white ring-1 ring-white/15" : "text-mist hover:text-white"}`;

  return (
    <AdminGate>
      <div>
        <p className="label">Creators</p>
        <h1 className="font-display mt-1 text-4xl font-semibold">{kind === "artist" ? "Music artists" : kind === "filmmaker" ? "Filmmakers" : "All creators"}</h1>
      </div>
      <Panel>
        <div className="flex flex-wrap items-center gap-2">
          {KINDS.map(([k, label]) => <Link key={k} href={href(k, status)} className={chip(kind === k)}>{label}</Link>)}
          <form className="ml-auto" action="/admin/creators">
            {kind && <input type="hidden" name="kind" value={kind} />}
            {status && <input type="hidden" name="status" value={status} />}
            <input name="q" defaultValue={sp.q} placeholder="Search name, email, city…" aria-label="Search creators"
              className="w-60 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-sm placeholder:text-mist/70 focus:border-white/40 focus:outline-none" />
          </form>
        </div>
        <div className="mt-3 flex flex-wrap gap-1 border-t border-white/10 pt-3">
          <Link href={href(kind, "")} className={chip(!status)}>Any status</Link>
          {Object.entries(STATUS_INFO).map(([s, info]) => (
            <Link key={s} href={href(kind, s)} className={chip(status === s)}>
              {info.label} <span className="font-mono text-[10px] text-mist">{all.filter((a) => a.status === s && (!kind || a.kind === kind)).length}</span>
            </Link>
          ))}
        </div>
        <ul className="-mx-3 mt-3">{list.map((a) => <CreatorRow key={a.id} app={a} />)}</ul>
        {list.length === 0 && <p className="py-6 text-center text-mist">No creators match.</p>}
      </Panel>
    </AdminGate>
  );
}
