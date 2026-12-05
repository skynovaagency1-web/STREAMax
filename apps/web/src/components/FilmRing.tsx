"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Title } from "@davimax/core";
import { KeyArt } from "./KeyArt";

/**
 * A strip of film bent into a turning ring: each frame is a poster between sprocket holes.
 * It drifts on its own, follows drags and swipes, and the frame facing you is named below.
 */
export function FilmRing({ label, titles: list }: { label: string; titles: Title[] }) {
  // A ring needs enough frames to read as a strip of film: repeat the list up to 16.
  const titles = list.length ? Array.from({ length: Math.max(list.length, Math.ceil(16 / list.length) * list.length) }, (_, k) => list[k % list.length]) : list;
  const ring = useRef<HTMLDivElement>(null);
  const angle = useRef(0);
  const vel = useRef(0);
  const drag = useRef<{ x: number; a: number; t: number } | null>(null);
  const [front, setFront] = useState(0);
  const [R, setR] = useState(620);
  const n = titles.length;
  const step = 360 / n;

  useEffect(() => {
    const fit = () => {
      const card = innerWidth < 640 ? 150 : 200;
      setR(Math.max(260, ((card + 22) * n) / (2 * Math.PI)));
    };
    fit();
    addEventListener("resize", fit);
    return () => removeEventListener("resize", fit);
  }, [n]);

  useEffect(() => {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let last = performance.now();
    let hover = false;
    const el = ring.current!;
    const enter = () => (hover = true);
    const leave = () => (hover = false);
    el.addEventListener("pointerenter", enter);
    el.addEventListener("pointerleave", leave);
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!drag.current) {
        angle.current += vel.current * dt;
        vel.current *= 0.94;
        if (!reduce && !hover && Math.abs(vel.current) < 4) angle.current -= 6 * dt; // slow drift
      }
      el.style.transform = `translateZ(${-R}px) rotateY(${angle.current}deg)`;
      const f = ((Math.round(-angle.current / step) % n) + n) % n;
      setFront((p) => (p === f ? p : f));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("pointerenter", enter);
      el.removeEventListener("pointerleave", leave);
    };
  }, [R, n, step]);

  const down = (e: React.PointerEvent) => {
    drag.current = { x: e.clientX, a: angle.current, t: performance.now() };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const move = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const na = d.a + (e.clientX - d.x) * 0.25;
    const now = performance.now();
    vel.current = ((na - angle.current) / Math.max(1, now - d.t)) * 1000 * 0.5;
    d.t = now;
    angle.current = na;
  };
  const up = () => (drag.current = null);
  const turn = (dir: number) => (vel.current += dir * 160);

  if (n === 0) return null;
  const t = titles[front];

  return (
    <section aria-roledescription="carousel" aria-label={label} className="film-ring-wrap relative overflow-hidden py-6">
      <div className="mx-auto flex max-w-[1400px] items-end justify-between px-4 sm:px-8">
        <h2 className="font-display text-3xl text-sand-50 sm:text-4xl">{label}</h2>
        <div className="flex gap-2">
          <button aria-label="Turn left" onClick={() => turn(1)} className="glass grid h-10 w-10 place-items-center rounded-full">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2"><path d="m15 18-6-6 6-6" /></svg>
          </button>
          <button aria-label="Turn right" onClick={() => turn(-1)} className="glass grid h-10 w-10 place-items-center rounded-full">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2"><path d="m9 18 6-6-6-6" /></svg>
          </button>
        </div>
      </div>

      <div
        className="film-ring-stage relative mx-auto h-[330px] touch-pan-y select-none sm:h-[400px]"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
      >
        <div ref={ring} className="film-ring absolute top-1/2 left-1/2">
          {titles.map((ti, k) => (
            <Link
              key={`${ti.id}-${k}`}
              href={`/title/${ti.slug}`}
              draggable={false}
              aria-label={ti.name}
              className={`film-frame absolute ${k === front ? "is-front" : ""}`}
              style={{ transform: `rotateY(${k * step}deg) translateZ(${R}px)` }}
              onClick={(e) => drag.current && e.preventDefault()}
            >
              <KeyArt title={ti} showName={false} className="aspect-[2/3] w-full rounded-[6px]" />
              <span className="film-num">{String((k % list.length) + 1).padStart(2, "0")}</span>
            </Link>
          ))}
        </div>
      </div>

      <p className="mt-2 text-center" aria-live="polite">
        <Link href={`/title/${t.slug}`} className="font-display text-2xl text-sand-50 hover:underline">{t.name}</Link>
        <span className="block font-mono text-[10px] tracking-[0.3em] text-sand-300 uppercase">
          {t.genres[0]} · {t.year}
        </span>
      </p>
    </section>
  );
}
