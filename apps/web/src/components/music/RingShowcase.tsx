"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { SpotlightArtist } from "@/lib/spotlight";
import { useMusic } from "./MusicProvider";

/**
 * "Turn the ring" showcase, after the user's davinova.com Fashion Show: the selected artist stands
 * large in the middle over a blurred copy of their own portrait, while small glass cards turn on a
 * ring in front of them. Arrows, drag, swipe, wheel and arrow keys turn the ring.
 * Davimaxx sand palette and fonts.
 */
export function RingShowcase({ title, lead, accent, items }: { title: string; accent: string; lead: string; items: SpotlightArtist[] }) {
  const m = useMusic();
  const [active, setActive] = useState(0);
  const drag = useRef<{ x: number; i: number } | null>(null);
  const wheelAt = useRef(0);
  const n = items.length;
  const go = useCallback((i: number) => setActive(((i % n) + n) % n), [n]);
  const a = items[active];
  const step = Math.min(30, 300 / n);
  const [R, setR] = useState(560);
  useEffect(() => {
    const fit = () => setR(Math.max(240, Math.min(560, window.innerWidth * 0.55)));
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

  return (
    <section aria-roledescription="carousel" aria-label={`${title} ${accent}`}>
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-2">
        <h2 className="text-4xl font-extralight tracking-[0.12em] uppercase sm:text-5xl">
          {title} <span className="font-medium">{accent}</span>
        </h2>
        <p className="max-w-sm text-sm text-mist">{lead}</p>
      </div>

      <div
        className="ring-stage relative mt-5 h-[460px] overflow-hidden rounded-[36px] sm:h-[560px]"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") go(active + 1);
          if (e.key === "ArrowLeft") go(active - 1);
        }}
        onPointerDown={(e) => (drag.current = { x: e.clientX, i: active })}
        onPointerUp={(e) => {
          const d = drag.current;
          drag.current = null;
          if (d && Math.abs(e.clientX - d.x) > 30) go(d.i - Math.sign(e.clientX - d.x) * Math.max(1, Math.round(Math.abs(e.clientX - d.x) / 140)));
        }}
        onWheel={(e) => {
          if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 12) return;
          const now = performance.now();
          if (now - wheelAt.current < 350) return;
          wheelAt.current = now;
          go(active + Math.sign(e.deltaX));
        }}
      >
        {/* Blurred copy of the portrait fills the stage */}
        {items.map((it, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={it.id}
            src={it.image}
            alt=""
            aria-hidden
            loading={i === active ? "eager" : "lazy"}
            className="ring-blur absolute inset-0 h-full w-full object-cover"
            data-on={i === active || undefined}
          />
        ))}
        <div aria-hidden className="ring-tint absolute inset-0" />

        {/* The selected artist, standing in the middle */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex h-[92%] justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img key={a.id} src={a.image} alt={a.name} className="ring-figure h-full w-auto max-w-[80%] object-contain object-bottom" />
        </div>

        {/* The ring */}
        <div className="absolute inset-x-0 top-1/2 h-[150px] -translate-y-1/2 [perspective:1100px] sm:h-[170px]">
          <div className="relative h-full [transform-style:preserve-3d]">
            {items.map((it, i) => {
              let d = i - active;
              if (d > n / 2) d -= n;
              if (d < -n / 2) d += n;
              const th = (d * step * Math.PI) / 180;
              const on = d === 0;
              return (
                <button
                  key={it.id}
                  onClick={() => go(i)}
                  aria-label={it.name}
                  aria-current={on || undefined}
                  className="ring-card absolute top-0 left-1/2 h-full w-[84px] overflow-hidden rounded-[16px] sm:w-[104px]"
                  data-on={on || undefined}
                  style={{
                    transform: `translateX(calc(-50% + ${Math.sin(th) * R}px)) translateZ(${(Math.cos(th) - 1) * R}px) rotateY(${d * step * 0.6}deg)`,
                    zIndex: 20 - Math.abs(d),
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={it.image} alt="" loading="lazy" className="h-full w-full object-cover object-top" />
                </button>
              );
            })}
          </div>
        </div>

        <ArrowButton side="left" onClick={() => go(active - 1)} />
        <ArrowButton side="right" onClick={() => go(active + 1)} />
      </div>

      {/* Caption bar */}
      <div className="mt-4 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-center" aria-live="polite">
        <span className="font-mono text-xs tracking-[0.2em] text-mist">
          {String(active + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}
        </span>
        <span className="text-base font-medium">
          {a.name} <span className="text-mist">· {a.genre} · {a.years}</span>
        </span>
        {a.slug ? (
          <Link href={`/music/artist/${a.slug}`} className="btn rounded-full bg-sand-100 px-5 py-2.5 text-xs font-semibold tracking-[0.15em] text-sand-900 uppercase">
            Listen now ↗
          </Link>
        ) : (
          <button
            onClick={() => m.follow(a.id, !m.isFollowing(a.id))}
            aria-pressed={m.isFollowing(a.id)}
            className="btn rounded-full bg-sand-100 px-5 py-2.5 text-xs font-semibold tracking-[0.15em] text-sand-900 uppercase"
          >
            {m.isFollowing(a.id) ? "Following · coming soon" : "Follow · coming soon"}
          </button>
        )}
      </div>
    </section>
  );
}

function ArrowButton({ side, onClick }: { side: "left" | "right"; onClick: () => void }) {
  return (
    <div className={`absolute top-1/2 z-30 -translate-y-1/2 ${side === "left" ? "left-4" : "right-4"}`}>
    <button onClick={onClick} aria-label={side === "left" ? "Previous" : "Next"} className="btn liquid grid h-12 w-12 place-items-center rounded-full text-sand-50">
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
        <path d={side === "left" ? "M19 12H5m6-6-6 6 6 6" : "M5 12h14m-6-6 6 6-6 6"} />
      </svg>
    </button>
    </div>
  );
}
