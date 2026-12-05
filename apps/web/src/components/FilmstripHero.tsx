"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Title } from "@davimax/core";
import { AccessBadge } from "./Badges";

/*
 * Davimax TV hero, after the 21st.dev "Hero Carousel" by crafterui
 * (https://21st.dev/@crafterui/components/hero-carousel), rebuilt without extra
 * dependencies and graded to the Davimax sand palette.
 *
 * A filmstrip of posters shares one top edge across the middle of the screen. The
 * focused film unfurls to full height while its neighbours stay cut in half, and the
 * whole background becomes that film, slowly pushing in and toned to warm sand.
 */

const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";
const SAND = "#8a7765";
const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));
const url = (s?: string) => (s ? `url(${JSON.stringify(s)})` : undefined);

export function FilmstripHero({ titles }: { titles: Title[] }) {
  const stage = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [drag, setDrag] = useState<{ x0: number; dx: number } | null>(null);
  const last = titles.length - 1;
  const go = useCallback((n: number) => setI(clamp(n, 0, Math.max(0, last))), [last]);

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const read = () => setBox({ w: el.clientWidth, h: el.clientHeight });
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Autoplay, paused while the visitor is pointing at or dragging the strip.
  useEffect(() => {
    if (paused || drag || titles.length < 2) return;
    const id = window.setTimeout(() => setI((n) => (n >= last ? 0 : n + 1)), 6500);
    return () => window.clearTimeout(id);
  }, [i, paused, drag, last, titles.length]);

  // Horizontal wheel / trackpad swipes step the strip; vertical scrolling stays with the page.
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    let acc = 0;
    let until = 0;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      if (e.timeStamp < until) return;
      acc += e.deltaX;
      if (Math.abs(acc) < 50) return;
      setI((n) => clamp(n + Math.sign(acc), 0, last));
      acc = 0;
      until = e.timeStamp + 420;
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [last]);

  const t = titles[i];
  if (!t) return null;

  const mobile = box.w < 640;
  const fullH = clamp(box.h * (mobile ? 0.3 : 0.34), 150, 380);
  const halfH = fullH / 2;
  const cardW = fullH * 0.68;
  const gap = Math.max(6, Math.round(cardW * 0.05));
  const step = cardW + gap;
  const x = box.w / 2 - (i * step + cardW / 2) + (drag?.dx ?? 0);
  const top = mobile ? 0.56 : 0.54;

  return (
    <section
      ref={stage}
      aria-roledescription="carousel"
      aria-label="Featured films"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") go(i - 1);
        if (e.key === "ArrowRight") go(i + 1);
      }}
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      style={{ WebkitMaskImage: "linear-gradient(180deg,#000 82%,transparent)", maskImage: "linear-gradient(180deg,#000 82%,transparent)" }}
      className="filmstrip-hero relative -mt-24 h-[100svh] min-h-[560px] w-full overflow-hidden bg-[#0b0807] text-sand-50 outline-none select-none"
    >
      {/* Background: every film stacked, the focused one fades in and slowly pushes in. */}
      {titles.map((ti, k) => (
        <div
          key={ti.id}
          aria-hidden
          className="absolute inset-0 transition-opacity duration-700 ease-out"
          style={{ opacity: k === i ? 1 : 0 }}
        >
          <div
            className={`absolute inset-0 bg-cover bg-center ${k === i ? "filmstrip-push" : ""}`}
            style={{
              backgroundImage: url(ti.artwork.backdrop ?? ti.artwork.poster),
              backgroundColor: ti.artwork.from,
            }}
          />
          {/* Keep the picture's light, take the Davimax sand hue. */}
          <div className="absolute inset-0" style={{ backgroundColor: SAND, mixBlendMode: "color" }} />
          <div className="absolute inset-0 opacity-50" style={{ backgroundColor: "#534133", mixBlendMode: "multiply" }} />
        </div>
      ))}
      <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/5 to-black/70" />
      <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[0.2] mix-blend-overlay" style={{ backgroundImage: GRAIN, backgroundSize: "180px 180px" }} />

      {/* Headline, just above the strip's top edge */}
      <div className="absolute inset-x-0 top-0 flex flex-col justify-end px-5 sm:px-10" style={{ height: `${top * 100}%`, paddingBottom: mobile ? 18 : 26 }}>
        <div className="flex w-full flex-wrap items-end gap-x-10 gap-y-3">
          <div key={t.id} className="min-w-0">
            <div className="filmstrip-rise mb-3 flex items-center gap-2" style={{ animationDelay: "0ms" }}>
              <span className="font-mono text-[10px] tracking-[0.35em] text-sand-200 uppercase">{t.isNew ? "Premiere" : "Now showing"}</span>
              <AccessBadge title={t} />
            </div>
            <h1 className="font-display text-[clamp(2.6rem,8.5vw,7.5rem)] leading-[0.86] font-medium tracking-[-0.02em] text-balance">
              {t.name.split(/\s+/).map((w, k) => (
                <span key={k} className="mr-[0.22em] inline-block overflow-hidden align-bottom">
                  <span className="filmstrip-line inline-block" style={{ animationDelay: `${k * 70}ms` }}>
                    {w}
                  </span>
                </span>
              ))}
            </h1>
            {t.tagline && (
              <p className="filmstrip-rise mt-3 max-w-xl text-base text-sand-100/90 italic sm:text-lg" style={{ animationDelay: "160ms" }}>
                {t.tagline}
              </p>
            )}
            <div className="filmstrip-rise mt-5 flex flex-wrap gap-3" style={{ animationDelay: "220ms" }}>
              <Link href={`/watch/${t.slug}`} className="shine-link rounded-full px-6 py-3 text-sm font-semibold">
                <span>▶&nbsp; Watch now</span>
              </Link>
              <Link href={`/title/${t.slug}`} className="glass liquid-press rounded-full px-6 py-3 text-sm font-semibold">
                More info
              </Link>
            </div>
          </div>
          <div className="ml-auto hidden items-end gap-8 font-mono text-[11px] tracking-[0.18em] text-sand-100/80 uppercase md:flex">
            {[String(t.year), t.genres.slice(0, 2).join(" · "), t.kind === "series" ? "Series" : "Film"].map((f, k) => (
              <span key={`${t.id}-${f}`} className="filmstrip-rise whitespace-nowrap" style={{ animationDelay: `${140 + k * 60}ms` }}>
                {f}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* The strip: one shared top edge, the focused film twice as tall */}
      <div className="absolute inset-x-0" style={{ top: `${top * 100}%`, height: fullH }}>
        <div
          className="flex items-start"
          style={{
            gap,
            transform: `translateX(${x}px)`,
            transition: drag ? "none" : "transform 700ms cubic-bezier(.2,.8,.2,1)",
            cursor: drag ? "grabbing" : "grab",
            touchAction: "pan-y",
          }}
          onPointerDown={(e) => {
            (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
            setDrag({ x0: e.clientX, dx: 0 });
          }}
          onPointerMove={(e) => drag && setDrag({ x0: drag.x0, dx: e.clientX - drag.x0 })}
          onPointerUp={() => {
            if (!drag) return;
            const moved = Math.abs(drag.dx) > 6;
            if (moved) go(i - Math.round(drag.dx / step));
            setDrag(null);
          }}
          onPointerCancel={() => setDrag(null)}
        >
          {titles.map((ti, k) => (
            <button
              key={ti.id}
              type="button"
              aria-label={ti.name}
              aria-current={k === i}
              onClick={() => (drag && Math.abs(drag.dx) > 6 ? null : go(k))}
              className="relative shrink-0 overflow-hidden"
              style={{
                width: cardW,
                height: k === i ? fullH : halfH,
                transition: "height 600ms cubic-bezier(.2,.8,.2,1)",
                background: `linear-gradient(135deg, ${ti.artwork.from}, ${ti.artwork.to})`,
              }}
            >
              <span
                aria-hidden
                className="absolute inset-0 bg-cover"
                style={{ backgroundImage: url(ti.artwork.poster ?? ti.artwork.backdrop), backgroundPosition: "50% 24%" }}
              />
              <span aria-hidden className="absolute inset-0 bg-black transition-opacity duration-500" style={{ opacity: k === i ? 0 : 0.25 }} />
              {k === i && <span aria-hidden className="absolute inset-0 ring-1 ring-sand-50/50 ring-inset" />}
            </button>
          ))}
        </div>
      </div>

      {/* Position rail */}
      <div className="absolute bottom-6 left-5 w-[min(40vw,240px)] sm:left-10">
        <div className="flex justify-between font-mono text-[11px] text-sand-100/80 tabular-nums">
          <span>{String(i + 1).padStart(2, "0")}</span>
          <span>{String(titles.length).padStart(2, "0")}</span>
        </div>
        <div className="relative mt-2 h-px w-full bg-sand-50/25">
          <div
            className="absolute inset-y-0 bg-sand-50 transition-[left] duration-500"
            style={{ width: `${100 / titles.length}%`, left: `${(i / titles.length) * 100}%` }}
          />
        </div>
      </div>
      <div className="absolute right-5 bottom-5 flex gap-2 sm:right-10">
        <button aria-label="Previous film" onClick={() => go(i - 1)} className="glass liquid-press grid h-10 w-10 place-items-center rounded-full">‹</button>
        <button aria-label="Next film" onClick={() => go(i + 1)} className="glass liquid-press grid h-10 w-10 place-items-center rounded-full">›</button>
      </div>
    </section>
  );
}
