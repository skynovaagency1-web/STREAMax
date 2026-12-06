"use client";

import Link from "next/link";
import { SCORES_PLAYLIST, musicLink } from "@/lib/links";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { formatPrice, ratingInfo, type Title } from "@davimax/core";
import { KeyArt } from "@/components/KeyArt";
import { credits } from "./credits";

import type { LaneTab } from "./tabs";
export type { LaneTab };

const ICONS: Record<LaneTab["icon"], React.ReactNode> = {
  you: <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8a7 7 0 0 1 14 0" />,
  new: <path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6" />,
  film: <path d="M4 5h16v14H4zM8 5v14M16 5v14M4 9h4M4 15h4M16 9h4M16 15h4" />,
  series: <path d="M3 7h18v12H3zM8 3l4 4 4-4" />,
  free: <path d="M7 4h10l3 5-8 11L4 9zM4 9h16M12 20 9 9l3-5 3 5z" />,
  classic: <path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-6a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM12 3v3M12 18v3M3 12h3M18 12h3" />,
};

const Icon = ({ name }: { name: LaneTab["icon"] }) => (
  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {ICONS[name]}
  </svg>
);

function length(t: Title) {
  if (t.kind === "series") {
    const n = t.seasons?.reduce((a, s) => a + s.episodes.length, 0) ?? 0;
    return `${t.seasons?.length ?? 1} season${(t.seasons?.length ?? 1) > 1 ? "s" : ""} · ${n} ep.`;
  }
  if (!t.durationMin) return "";
  const h = Math.floor(t.durationMin / 60), m = t.durationMin % 60;
  return h ? `${h} h ${String(m).padStart(2, "0")}` : `${m} min`;
}

function access(t: Title) {
  if (t.minPlan === "free") return "Free with ads";
  if (t.ppv) return `Rent ${formatPrice(t.ppv.rentCents)}`;
  return t.minPlan === "premium" ? "Premium" : "Standard";
}

/**
 * Browse page laid out like a smart-TV shelf: an info card on the left, the focused poster
 * with a play overlay, and the rest of the row receding into the distance on the right.
 * Arrow keys, wheel, swipe or a click move the focus.
 */

export function TvLane({
  label,
  titles,
  tabs,
  current,
  eyebrow = "Davimax TV · Browse",
  heading: H = "h1",
  verticalWheel = true,
}: {
  label: string;
  titles: Title[];
  tabs: LaneTab[];
  current: string;
  eyebrow?: string;
  heading?: "h1" | "h2";
  /** false on pages that scroll on: only horizontal / shift-wheel moves the row. */
  verticalWheel?: boolean;
}) {
  const [q, setQ] = useState("");
  const [i, setI] = useState(0);
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return titles;
    return titles.filter((t) => [t.name, t.director ?? "", ...t.genres, String(t.year)].some((x) => x.toLowerCase().includes(s)));
  }, [titles, q]);
  const n = list.length;
  const k = Math.min(i, Math.max(0, n - 1));
  const t = list[k];
  const go = useCallback((d: number) => setI((x) => Math.max(0, Math.min(n - 1, Math.min(x, n - 1) + d))), [n]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "INPUT") return;
      if (e.key === "ArrowRight") (e.preventDefault(), go(1));
      if (e.key === "ArrowLeft") (e.preventDefault(), go(-1));
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [go]);

  // wheel (horizontal or vertical over the lane) and swipe
  const lane = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = lane.current;
    if (!el) return;
    let acc = 0, last = 0, sx = 0;
    const wheel = (e: WheelEvent) => {
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      const vertical = Math.abs(e.deltaX) <= Math.abs(e.deltaY) && !e.shiftKey;
      if (vertical && (!verticalWheel || Math.abs(e.deltaY) < 4)) return;
      e.preventDefault();
      acc += d;
      const now = performance.now();
      if (Math.abs(acc) > 60 && now - last > 180) {
        go(acc > 0 ? 1 : -1);
        acc = 0;
        last = now;
      }
    };
    const down = (e: TouchEvent) => (sx = e.touches[0].clientX);
    const up = (e: TouchEvent) => {
      const dx = e.changedTouches[0].clientX - sx;
      if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
    };
    el.addEventListener("wheel", wheel, { passive: false });
    el.addEventListener("touchstart", down, { passive: true });
    el.addEventListener("touchend", up, { passive: true });
    return () => {
      el.removeEventListener("wheel", wheel);
      el.removeEventListener("touchstart", down);
      el.removeEventListener("touchend", up);
    };
  }, [go, verticalWheel]);

  const c = t ? credits(t) : null;
  const keywords = t ? [...t.genres, ...(t.director ? [t.director] : []), String(t.year)] : [];

  return (
    <section className="tv-lane mx-auto max-w-[1400px] px-3 pt-3 sm:px-6">
      <div className="relative overflow-hidden rounded-[28px] bg-[radial-gradient(120%_80%_at_70%_40%,#3a2f28_0%,#221b17_55%,#171210_100%)] ring-1 ring-[#cdb69e]/15">
        {/* top bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 px-6 pt-6 sm:px-10 sm:pt-8">
          <div>
            <p className="font-mono text-[10px] tracking-[0.25em] text-[#bab0a7] uppercase">{eyebrow}</p>
            <H className="mt-1 font-display text-4xl leading-none text-[#f2e6d8] sm:text-5xl">{label}</H>
          </div>
          <label className="flex w-full items-center gap-2 rounded-full border border-[#cdb69e]/25 bg-[#f2e6d8]/[0.04] px-4 py-2.5 text-sm text-[#e3d3c1] sm:w-72">
            <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 opacity-70" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
              <circle cx="11" cy="11" r="6.5" />
              <path d="m16 16 4 4" />
            </svg>
            <input
              value={q}
              onChange={(e) => (setQ(e.target.value), setI(0))}
              placeholder="Search title, genre, director"
              className="w-full bg-transparent outline-none placeholder:text-[#bab0a7]/60"
              aria-label={`Search ${label}`}
            />
          </label>
        </div>

        {t && c ? (
          <div className="grid gap-6 px-6 pt-8 pb-6 sm:px-10 lg:grid-cols-[340px_minmax(0,1fr)] lg:gap-10 lg:pt-10">
            {/* info card */}
            <div key={t.id} className="cover-in order-2 self-end rounded-3xl border border-[#cdb69e]/20 bg-[#f2e6d8]/[0.06] p-6 backdrop-blur-md lg:order-1 lg:mb-6">
              <p className="font-mono text-[10px] tracking-[0.2em] text-[#cdb69e] uppercase">
                {t.kind === "series" ? "Series" : "Film"} · {t.genres[0]}
              </p>
              <h2 className="mt-2 font-display text-3xl leading-[1.05] text-[#f2e6d8]">{t.name}</h2>
              <p className="mt-3 line-clamp-4 text-sm leading-relaxed text-[#e3d3c1]/85">{t.synopsis}</p>
              <dl className="mt-5 grid grid-cols-3 gap-3 border-t border-[#cdb69e]/15 pt-4 text-[#f2e6d8]">
                {[
                  ["Year", c.year],
                  ["Length", length(t) || "—"],
                  ["Rating", ratingInfo(t.rating).short],
                ].map(([a, b]) => (
                  <div key={a}>
                    <dt className="font-mono text-[9px] tracking-[0.18em] text-[#bab0a7] uppercase">{a}</dt>
                    <dd className="mt-1 text-sm">{b}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-4 text-xs text-[#bab0a7]">
                {c.director ? `Directed by ${c.director} · ` : ""}
                {access(t)}
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                <Link href={`/watch/${t.slug}`} className="inline-flex items-center gap-2 rounded-full bg-[#e3d3c1] px-5 py-2.5 text-sm font-medium text-[#221b17] transition hover:bg-[#f2e6d8]">
                  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden>
                    <path d="M7 4.5v15l12-7.5z" />
                  </svg>
                  Play
                </Link>
                <Link href={`/title/${t.slug}`} className="rounded-full border border-[#cdb69e]/30 px-5 py-2.5 text-sm text-[#f2e6d8] transition hover:bg-[#f2e6d8]/10">
                  Details
                </Link>
                <a href={musicLink(`/playlist/${SCORES_PLAYLIST}`)} title="Open the Cinema Scores playlist on Davimax Music" className="inline-flex items-center gap-1.5 rounded-full border border-[#cdb69e]/30 px-4 py-2.5 text-sm whitespace-nowrap text-[#f2e6d8] transition hover:bg-[#f2e6d8]/10">
                  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path d="M9 18V5l11-2v13M9 18a3 3 0 1 1-3-3 3 3 0 0 1 3 3zm11-2a3 3 0 1 1-3-3 3 3 0 0 1 3 3z" />
                  </svg>
                  Listen to score
                </a>
              </div>
            </div>

            {/* poster lane */}
            <div ref={lane} className="relative order-1 h-[340px] [perspective:1100px] sm:h-[420px] lg:order-2 lg:h-[500px]" role="listbox" aria-label={label}>
              {list.map((x, j) => {
                const d = j - k;
                if (d < -1 || d > 7) return null;
                const focus = d === 0;
                const style: React.CSSProperties =
                  d < 0
                    ? { transform: "translate3d(-60%,0,0) rotateY(10deg)", opacity: 0, pointerEvents: "none" }
                    : focus
                      ? { transform: "translate3d(0,0,0)", zIndex: 20 }
                      : {
                          transform: `translate3d(calc(var(--lane-w) * ${0.55 + d * 0.55}), ${d * -2}%, ${-d * 150}px) rotateY(-32deg)`,
                          opacity: d >= 6 ? Math.max(0, 1 - (d - 5) * 0.4) : 1,
                          zIndex: 20 - d,
                          filter: `brightness(${1 - d * 0.08})`,
                        };
                return (
                  <button
                    key={x.id}
                    type="button"
                    role="option"
                    aria-selected={focus}
                    onClick={() => (focus ? (location.href = `/watch/${x.slug}`) : setI(j))}
                    className="absolute top-1/2 left-0 w-[var(--lane-w)] origin-left -translate-y-1/2 text-left transition-[transform,opacity,filter] duration-500 ease-[cubic-bezier(.2,.7,.2,1)] [--lane-w:150px] sm:[--lane-w:200px] lg:[--lane-w:250px]"
                    style={{ ...style, marginTop: 0, translate: "0 -50%" }}
                    aria-label={focus ? `Play ${x.name}` : x.name}
                  >
                    <div className={`group relative overflow-hidden rounded-2xl ${focus ? "ring-2 ring-[#e3d3c1] shadow-[0_30px_60px_-20px_rgba(0,0,0,0.9)]" : "ring-1 ring-white/10"}`}>
                      <KeyArt title={x} className="aspect-[2/3]" />
                      {focus && (
                        <span className="absolute inset-0 grid place-items-center bg-[#221b17]/25">
                          <span className="flex flex-col items-center gap-2">
                            <span className="grid h-16 w-16 place-items-center rounded-full border border-[#f2e6d8]/70 bg-[#221b17]/40 text-[#f2e6d8] backdrop-blur-sm transition group-hover:scale-105">
                              <svg viewBox="0 0 24 24" className="ml-1 h-7 w-7" fill="currentColor" aria-hidden>
                                <path d="M7 4.5v15l12-7.5z" />
                              </svg>
                            </span>
                            <span className="font-mono text-[10px] tracking-[0.3em] text-[#f2e6d8] uppercase">Play</span>
                          </span>
                        </span>
                      )}
                    </div>
                    {/* floor reflection */}
                    <div className="pointer-events-none mt-2 h-10 overflow-hidden rounded-2xl opacity-25 [mask-image:linear-gradient(to_bottom,black,transparent)]">
                      <KeyArt title={x} className="aspect-[2/3] -scale-y-100" />
                    </div>
                  </button>
                );
              })}
              <div className="absolute right-0 bottom-0 flex gap-2">
                <button type="button" onClick={() => go(-1)} disabled={k === 0} className="grid h-10 w-10 place-items-center rounded-full border border-[#cdb69e]/30 text-[#f2e6d8] disabled:opacity-30" aria-label="Previous">
                  ‹
                </button>
                <button type="button" onClick={() => go(1)} disabled={k >= n - 1} className="grid h-10 w-10 place-items-center rounded-full border border-[#cdb69e]/30 text-[#f2e6d8] disabled:opacity-30" aria-label="Next">
                  ›
                </button>
              </div>
              <p className="absolute bottom-3 left-0 font-mono text-[10px] tracking-[0.2em] text-[#bab0a7]">
                {String(k + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}
              </p>
            </div>
          </div>
        ) : (
          <p className="px-10 py-24 text-center text-[#bab0a7]">Nothing matches “{q}”.</p>
        )}

        {/* bottom bar */}
        <div className="grid gap-4 border-t border-[#cdb69e]/15 bg-[#f2e6d8]/[0.03] px-6 py-5 sm:px-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)] lg:items-center">
          <nav className="no-scrollbar flex gap-1 overflow-x-auto" aria-label="Categories">
            {tabs.map((tab) => {
              const on = tab.href.endsWith(`/${current}`);
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  className={`flex min-w-[76px] shrink-0 flex-col items-center gap-1.5 rounded-2xl px-3 py-2.5 text-[11px] transition ${on ? "bg-[#e3d3c1] text-[#221b17]" : "text-[#e3d3c1] hover:bg-[#f2e6d8]/10"}`}
                >
                  <Icon name={tab.icon} />
                  {tab.label}
                </Link>
              );
            })}
          </nav>
          <div className="rounded-2xl border border-[#cdb69e]/20 px-4 py-3">
            <p className="font-mono text-[9px] tracking-[0.25em] text-[#cdb69e] uppercase">Keyword</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {keywords.map((w) => (
                <button key={w} type="button" onClick={() => (setQ(w), setI(0))} className="rounded-full bg-[#f2e6d8]/[0.07] px-3 py-1 text-xs text-[#e3d3c1] transition hover:bg-[#f2e6d8]/15">
                  {w}
                </button>
              ))}
              {q && (
                <button type="button" onClick={() => setQ("")} className="rounded-full px-3 py-1 text-xs text-[#bab0a7] underline underline-offset-2">
                  Clear
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
