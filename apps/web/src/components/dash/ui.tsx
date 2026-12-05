import Link from "next/link";
import { STATUS_INFO, type VerificationStatus } from "@davimax/core/creators";

/** Shared building blocks for the admin site and the creator dashboards. Server-safe, no client JS. */

export function Panel({ title, hint, action, children, className = "" }: {
  title?: string;
  hint?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`glass rounded-card p-5 sm:p-6 ${className}`}>
      {(title || action) && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            {title && <h2 className="font-display text-xl font-semibold">{title}</h2>}
            {hint && <p className="mt-0.5 text-sm text-mist">{hint}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function StatTile({ label, value, sub, accent }: { label: string; value: string; sub?: string; accent?: boolean }) {
  return (
    <div className={`glass rounded-card p-5 ${accent ? "ring-1 ring-amber/50" : ""}`}>
      <p className="label !text-mist">{label}</p>
      <p className={`font-display mt-2 text-3xl font-semibold ${accent ? "text-brand" : ""}`}>{value}</p>
      {sub && <p className="mt-1 text-xs text-mist">{sub}</p>}
    </div>
  );
}

const TONE: Record<"ok" | "wait" | "warn" | "bad", { cls: string; icon: string }> = {
  ok: { cls: "border-[#a9b89a]/50 bg-[#a9b89a]/15 text-[#d5e0c8]", icon: "✓" },
  wait: { cls: "border-white/20 bg-white/5 text-mist", icon: "◷" },
  warn: { cls: "border-[#d9b27c]/50 bg-[#d9b27c]/15 text-[#ecd2a8]", icon: "!" },
  bad: { cls: "border-[#c98b7a]/50 bg-[#c98b7a]/15 text-[#e8b9ab]", icon: "×" },
};

export function Pill({ tone, children }: { tone: keyof typeof TONE; children: React.ReactNode }) {
  const t = TONE[tone];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${t.cls}`}>
      <span aria-hidden>{t.icon}</span>
      {children}
    </span>
  );
}

export function StatusPill({ status }: { status: VerificationStatus }) {
  const s = STATUS_INFO[status];
  return <Pill tone={s.tone}>{s.label}</Pill>;
}

export function ProgressBar({ percent, label }: { percent: number; label?: string }) {
  return (
    <div>
      {label && (
        <div className="mb-1.5 flex justify-between text-xs text-mist">
          <span>{label}</span>
          <span className="font-mono">{percent}%</span>
        </div>
      )}
      <div className="h-1.5 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full rounded-full" style={{ width: `${percent}%`, background: "var(--grad)" }} />
      </div>
    </div>
  );
}

/** A checklist. With `toggle`, each item becomes a form button (admin). */
export function Checklist({ items, toggle }: {
  items: { id: string; label: string; help: string; done: boolean; required?: boolean; href?: string }[];
  toggle?: (id: string, done: boolean) => React.ReactNode;
}) {
  return (
    <ul className="divide-y divide-white/10">
      {items.map((c) => (
        <li key={c.id} className="flex items-start gap-3 py-3">
          <span
            aria-hidden
            className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border text-[11px] ${
              c.done ? "border-transparent text-on-accent" : "border-white/30 text-transparent"
            }`}
            style={c.done ? { background: "var(--grad)" } : undefined}
          >
            ✓
          </span>
          <div className="min-w-0 flex-1">
            <p className={`text-sm font-medium ${c.done ? "" : "text-white"}`}>
              {c.href && !c.done ? <Link href={c.href} className="underline decoration-white/30 underline-offset-4 hover:decoration-white">{c.label}</Link> : c.label}
              {c.required === false && <span className="ml-2 text-xs text-mist">optional</span>}
              <span className="sr-only">{c.done ? " (done)" : " (to do)"}</span>
            </p>
            <p className="text-xs text-mist">{c.help}</p>
          </div>
          {toggle?.(c.id, c.done)}
        </li>
      ))}
    </ul>
  );
}

/**
 * Single-series column chart (one value per day). Bars are thin with rounded tops,
 * a 2px gap between them, and each bar shows its value on hover / focus.
 */
export function BarChart({ data, unit, height = 160 }: { data: { label: string; value: number }[]; unit: string; height?: number }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const ticks = [max, Math.round(max / 2)];
  return (
    <figure>
      <div className="relative" style={{ height }}>
        {ticks.map((t) => (
          <div key={t} className="absolute inset-x-0 border-t border-dashed border-white/10" style={{ bottom: `${(t / max) * 100}%` }}>
            <span className="absolute -top-2.5 right-0 font-mono text-[10px] text-mist">{t.toLocaleString("fr-FR")}</span>
          </div>
        ))}
        <div className="absolute inset-0 right-12 flex items-end gap-[2px] border-b border-white/20">
          {data.map((d) => (
            <div key={d.label} tabIndex={0} className="group relative flex h-full flex-1 items-end outline-none">
              <div
                className="w-full rounded-t-[4px] bg-amber/70 transition group-hover:bg-amber group-focus:bg-amber"
                style={{ height: `${Math.max(1, (d.value / max) * 100)}%` }}
              />
              <div className="glass pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 hidden -translate-x-1/2 rounded-lg px-2.5 py-1.5 text-xs whitespace-nowrap group-hover:block group-focus:block">
                <span className="text-mist">{d.label}</span> · <b>{d.value.toLocaleString("fr-FR")}</b> {unit}
              </div>
            </div>
          ))}
        </div>
      </div>
      <figcaption className="mt-2 flex justify-between pr-12 font-mono text-[10px] text-mist">
        <span>{data[0]?.label}</span>
        <span>{data[data.length - 1]?.label}</span>
      </figcaption>
    </figure>
  );
}

/** Ranked horizontal bars with the value written at the end (cities, sources, countries). */
export function RankBars({ rows, format = (n) => n.toLocaleString("fr-FR") }: { rows: { label: string; value: number }[]; format?: (n: number) => string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.label}>
          <div className="mb-1 flex justify-between text-sm">
            <span>{r.label}</span>
            <span className="font-mono text-xs text-mist">{format(r.value)}</span>
          </div>
          <div className="h-1.5 rounded-full bg-white/10">
            <div className="h-full rounded-full bg-amber/80" style={{ width: `${(r.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function DemoBanner({ children }: { children: React.ReactNode }) {
  return <p className="glass rounded-2xl px-4 py-3 text-sm text-mist">{children}</p>;
}

export const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
export const fmtNum = (n: number) => n.toLocaleString("fr-FR");
export const fmtEur = (cents: number) => (cents / 100).toLocaleString("fr-FR", { style: "currency", currency: "EUR" });
