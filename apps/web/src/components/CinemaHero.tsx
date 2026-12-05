"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Title } from "@davimax/core";
import { AccessBadge, Meta } from "./Badges";


/** Background for a title: its backdrop image, over a gradient that shows if the image is missing. */
function art(t: Title) {
  const { from, to, backdrop, poster } = t.artwork;
  const img = backdrop ?? poster;
  return [img ? `url(${JSON.stringify(img)})` : null, `radial-gradient(circle at 70% 30%, ${to}cc 0%, transparent 50%)`, `linear-gradient(135deg, ${from} 0%, #0b0807 85%)`]
    .filter(Boolean)
    .join(", ");
}

/**
 * Davimax TV hero, a cinema hall instead of a banner: a projector beam full of drifting dust
 * throws the featured film onto a curved cinemascope screen, the light spills onto the floor and
 * the seat backs. Changing film flickers the projector like a reel change.
 */
export function CinemaHero({ titles }: { titles: Title[] }) {
  const [i, setI] = useState(0);
  const [reel, setReel] = useState(false);
  const t = titles[i];
  const root = useRef<HTMLElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const dust = useRef<HTMLCanvasElement>(null);
  const beam = useRef<HTMLDivElement>(null);
  const projector = useRef<HTMLCanvasElement>(null);

  const go = (n: number) => {
    if (n === i) return;
    setReel(true);
    setTimeout(() => setI(n), 260);
    setTimeout(() => setReel(false), 700);
  };

  useEffect(() => {
    if (titles.length < 2) return;
    const id = setTimeout(() => go((i + 1) % titles.length), 9000);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, titles.length]);

  // Dust in the beam + beam geometry that follows the screen.
  useEffect(() => {
    const el = root.current!;
    const c = dust.current!;
    const ctx = c.getContext("2d")!;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    let w = 0;
    let h = 0;
    let src = { x: 0, y: 0 };
    let hull: { x: number; y: number }[] = [];
    let lens: { x: number; y: number } | null = null; // page position of the projector lens
    const cross = (o: { x: number; y: number }, a: { x: number; y: number }, b: { x: number; y: number }) =>
      (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
    const convexHull = (pts: { x: number; y: number }[]) => {
      const p = [...pts].sort((a, b) => a.x - b.x || a.y - b.y);
      const lower: typeof p = [];
      for (const q of p) {
        while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], q) <= 0) lower.pop();
        lower.push(q);
      }
      const upper: typeof p = [];
      for (const q of [...p].reverse()) {
        while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], q) <= 0) upper.pop();
        upper.push(q);
      }
      return [...lower.slice(0, -1), ...upper.slice(0, -1)];
    };
    const fit = () => {
      w = el.clientWidth;
      h = el.clientHeight;
      c.width = w * dpr;
      c.height = h * dpr;
      const r = screen.current!.getBoundingClientRect();
      const o = el.getBoundingClientRect();
      const x0 = r.left - o.left;
      const y0 = r.top - o.top;
      const corners = [
        { x: x0, y: y0 }, { x: x0 + r.width, y: y0 },
        { x: x0, y: y0 + r.height }, { x: x0 + r.width, y: y0 + r.height },
      ];
      // The light comes from the projector lens in the top-right corner (or the room centre until it loads).
      src = lens ? { x: lens.x - o.left, y: lens.y - o.top } : { x: w * 0.85, y: y0 };
      hull = convexHull([src, ...corners]);
      const b = beam.current;
      if (b) {
        b.style.setProperty("clip-path", `polygon(${hull.map((q) => `${q.x}px ${q.y}px`).join(", ")})`);
        b.style.setProperty("--lx", `${src.x}px`);
        b.style.setProperty("--ly", `${src.y}px`);
      }
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);

    // Point inside the beam (the convex hull of the lens and the screen's corners).
    const inBeam = (x: number, y: number) => {
      const p = { x, y };
      for (let k = 0; k < hull.length; k++) if (cross(hull[k], hull[(k + 1) % hull.length], p) < 0) return false;
      return hull.length > 2;
    };

    let proj: { dispose(): void; report(): void } | null = null;
    let dead = false;
    if (projector.current) {
      import("./tv/projector3d").then(({ mountProjector }) => {
        if (dead || !projector.current) return;
        proj = mountProjector(projector.current, (x, y) => {
          lens = { x, y };
          fit();
        }, { reduce });
      });
    }

    const N = Math.round(Math.min(420, (w * h) / 2600));
    const motes = Array.from({ length: N }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: Math.random() * 1.6 + 0.3,
      vx: (Math.random() - 0.5) * 6,
      vy: (Math.random() - 0.5) * 4 - 1.5,
      tw: Math.random() * 6.28,
    }));
    let raf = 0;
    let last = performance.now();
    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      for (const m of motes) {
        if (!reduce) {
          m.x += (m.vx + Math.sin(now / 1700 + m.tw) * 4) * dt;
          m.y += m.vy * dt;
          if (m.x < -5) m.x = w + 5;
          if (m.x > w + 5) m.x = -5;
          if (m.y < -5) m.y = h + 5;
          if (m.y > h + 5) m.y = -5;
        }
        const lit = inBeam(m.x, m.y);
        const a = lit ? 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(now / 300 + m.tw)) : 0.05;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r * (lit ? 1.2 : 0.8), 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,240,220,${a})`;
        ctx.fill();
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      proj?.dispose();
    };
  }, []);

  if (!t) return null;
  const bg = art(t);

  return (
    <section ref={root} aria-label="Featured" className={`cinema relative -mt-24 overflow-hidden pt-[196px] sm:pt-28 ${reel ? "is-reel" : ""}`}>
      {/* Curved cinemascope screen */}
      <div className="cinema-room relative mx-auto w-[min(92vw,1180px)] sm:w-[min(76vw,1100px)] lg:mr-auto lg:ml-[5vw] lg:w-[min(64vw,1020px)]">
        <div ref={screen} className="cinema-screen relative mx-auto aspect-[2.39/1] w-full">
          <div aria-hidden className="cinema-canvas absolute inset-0" style={{ backgroundImage: bg }} />
          <div aria-hidden className="cinema-sheen pointer-events-none absolute inset-0" />
        </div>
        {/* Light spill on the floor */}
        <div aria-hidden className="cinema-spill pointer-events-none absolute inset-x-[6%] -bottom-24 h-32" style={{ backgroundImage: bg }} />
      </div>

      <div ref={beam} aria-hidden className="cinema-beam pointer-events-none absolute inset-0" />
      <canvas ref={dust} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />
      {/* The projector itself, top right, throwing the beam onto the screen */}
      <canvas
        ref={projector}
        aria-hidden
        className="pointer-events-none absolute top-[96px] right-1 z-[2] h-[120px] w-[150px] sm:top-24 sm:right-0 sm:h-[220px] sm:w-[260px] lg:top-16 lg:right-3 lg:h-[300px] lg:w-[350px]"
      />

      {/* Copy */}
      <div className="relative z-[2] mx-auto mt-10 flex max-w-3xl flex-col items-center px-6 text-center">
        <div className="mb-3 flex items-center gap-2">
          <span className="font-mono text-[10px] tracking-[0.35em] text-sand-300 uppercase">{t.isNew ? "Premiere" : "Now showing"}</span>
          <AccessBadge title={t} />
        </div>
        <h1 key={t.id} className="cinema-title font-display text-5xl leading-none text-balance text-sand-50 sm:text-7xl">
          {t.name}
        </h1>
        {t.tagline && <p className="mt-3 text-lg text-sand-200 italic">{t.tagline}</p>}
        <div className="mt-3">
          <Meta title={t} />
        </div>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href={`/watch/${t.slug}`} className="shine-link inline-flex items-center gap-2 rounded-full px-7 py-3">
            <span>▶&nbsp; Watch now</span>
          </Link>
          <Link href={`/title/${t.slug}`} className="glass inline-flex items-center rounded-full px-6 py-3 text-sm font-semibold transition hover:bg-white/15">
            More info
          </Link>
        </div>
        {titles.length > 1 && (
          <div className="mt-7 flex gap-2" role="tablist" aria-label="Featured films">
            {titles.map((ft, n) => (
              <button
                key={ft.id}
                role="tab"
                aria-selected={n === i}
                aria-label={`Show ${ft.name}`}
                onClick={() => go(n)}
                className={`cinema-reel h-6 w-6 rounded-full transition ${n === i ? "is-on" : ""}`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Seat backs catching the light */}
      <div aria-hidden className="cinema-seats pointer-events-none relative z-[1] -mt-2 h-20" />
    </section>
  );
}
