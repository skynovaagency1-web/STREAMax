"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Title } from "@davimax/core";
import { img } from "@/lib/img";

const R = 900; // radius of the curved wall, px (at full scale)
const STEP = 16; // degrees between panels
const W = 214;
const H = 300;

/**
 * "Trending" as a curved wall of tall panels around the viewer, each with its name above,
 * standing in still water that mirrors and ripples them. Sand palette only.
 */
export function TrendingWall({ titles }: { titles: Title[] }) {
  const list = titles.slice(0, 8);
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [hover, setHover] = useState<number | null>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setScale(Math.max(0.62, Math.min(1, e.contentRect.width / 1240))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  if (!list.length) return null;
  const mid = (list.length - 1) / 2;

  return (
    <section className="mx-auto max-w-[1400px] px-3 sm:px-6" aria-labelledby="trending-h">
      <div ref={box} className="trend-room relative overflow-hidden rounded-[28px] ring-1 ring-[#cdb69e]/15">
        {/* moon + title */}
        <div className="trend-moon pointer-events-none absolute left-1/2 -top-[38%] aspect-square w-[34%] -translate-x-1/2 rounded-full" aria-hidden />
        <div className="relative z-10 pt-8 text-center sm:pt-10">
          <p className="font-mono text-[10px] tracking-[0.3em] text-[#bab0a7] uppercase">Davimaxx TV</p>
          <h2 id="trending-h" className="mt-1 font-display text-4xl text-[#f2e6d8] sm:text-5xl">
            Trending
          </h2>
        </div>

        {/* the wall */}
        <div className="relative" style={{ height: 560 * scale }}>
          <div
            className="absolute left-1/2 top-0 origin-top"
            style={{ width: 1240, height: 560, marginLeft: -620, transform: `scale(${scale})`, perspective: 1000, perspectiveOrigin: "50% 38%" }}
          >
            <ul className="absolute inset-0 [transform-style:preserve-3d]" style={{ transform: `translateZ(${R - 520}px)` }}>
              {list.map((t, i) => {
                const a = (i - mid) * STEP;
                const src = img(t.artwork.poster ?? t.artwork.backdrop);
                const on = hover === i;
                return (
                  <li
                    key={t.id}
                    className="absolute left-1/2 top-[70px] [transform-style:preserve-3d]"
                    style={{ width: W, marginLeft: -W / 2, transform: `rotateY(${-a}deg) translateZ(${-R}px)` }}
                  >
                    <Link
                      href={`/title/${t.slug}`}
                      onMouseEnter={() => setHover(i)}
                      onMouseLeave={() => setHover(null)}
                      onFocus={() => setHover(i)}
                      onBlur={() => setHover(null)}
                      className="group block outline-none"
                      aria-label={`${t.name}, ${t.year}`}
                    >
                      <span className={`block truncate pb-2 font-mono text-[11px] tracking-[0.18em] uppercase transition ${on ? "text-[#f2e6d8]" : "text-[#bab0a7]"}`}>{t.name}</span>
                      <span
                        className={`trend-panel relative block overflow-hidden bg-[#2c241f] transition duration-500 ${on ? "-translate-y-2 shadow-[0_0_60px_-10px_rgba(227,211,193,0.55)]" : ""}`}
                        style={{ height: H }}
                      >
                        {src && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={src} alt="" loading="lazy" className={`h-full w-full object-cover transition duration-700 ${on ? "scale-105" : ""}`} />
                        )}
                        <span className="absolute inset-0 bg-gradient-to-t from-[#221b17]/70 via-transparent to-[#221b17]/20" />
                        <span className={`absolute inset-x-3 bottom-3 font-mono text-[10px] tracking-[0.15em] text-[#e3d3c1] uppercase transition ${on ? "opacity-100" : "opacity-0"}`}>
                          {t.year} · {t.genres[0]}
                        </span>
                      </span>
                      {/* reflection in the water */}
                      <span className="trend-reflect pointer-events-none block overflow-hidden" style={{ height: H * 0.75 }} aria-hidden>
                        {src && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={src} alt="" loading="lazy" className="block w-full object-cover" style={{ height: H }} />
                        )}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
          {/* water surface + floating lights */}
          <div className="trend-water pointer-events-none absolute inset-x-0 bottom-0 h-[46%]" aria-hidden />
          {[18, 47, 71].map((x, k) => (
            <span key={x} className="trend-orb pointer-events-none absolute rounded-full" style={{ left: `${x}%`, bottom: `${10 + k * 6}%`, width: 18 - k * 4, height: 18 - k * 4, animationDelay: `${k * 1.7}s` }} aria-hidden />
          ))}
        </div>

        {/* ripple filter for the reflections */}
        <svg width="0" height="0" className="absolute" aria-hidden>
          <filter id="trend-ripple">
            <feTurbulence type="fractalNoise" baseFrequency="0.006 0.09" numOctaves="2" seed="3">
              <animate attributeName="baseFrequency" dur="9s" values="0.006 0.09;0.008 0.12;0.006 0.09" repeatCount="indefinite" />
            </feTurbulence>
            <feDisplacementMap in="SourceGraphic" scale="14" />
          </filter>
        </svg>
      </div>
    </section>
  );
}
