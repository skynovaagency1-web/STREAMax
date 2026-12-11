"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";

function useScene(kind: "landing" | "sculpture", stills: string[] = []) {
  const ref = useRef<HTMLCanvasElement>(null);
  const key = stills.join("|");
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let off = false;
    let dispose: (() => void) | undefined;
    import("./landing3d")
      .then((m) => {
        if (off) return;
        const s = kind === "landing" ? m.mountLanding(canvas, { reduce, stills: key ? key.split("|") : [] }) : m.mountSculpture(canvas, { reduce });
        dispose = () => s.dispose();
        canvas.dataset.ready = "1";
      })
      .catch(() => undefined);
    return () => {
      off = true;
      dispose?.();
    };
  }, [kind, key]);
  return ref;
}

const Arrow = () => (
  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

/**
 * TV landing hero: a surreal sand-coloured seascape in 3D (projector on the rocks, a film
 * ribbon curling up from the sea) with a big serif title, then a curved panel with a small
 * sculpture and two short columns.
 */
export function TvLanding({ stills, count }: { stills: string[]; count: number }) {
  const hero = useScene("landing", stills);
  const sculpt = useScene("sculpture");

  return (
    <section className="tv-landing relative">
      <div className="relative mx-auto max-w-[1400px] px-3 pt-3 sm:px-6">
        <div className="relative h-[min(86svh,820px)] min-h-[620px] overflow-hidden rounded-[28px] bg-[linear-gradient(180deg,#d9c8b5_0%,#e3d3c1_42%,#efe3d4_62%,#cdb69e_100%)] text-[#221b17]">
          <canvas ref={hero} className="landing-canvas absolute inset-0 h-full w-full" aria-hidden />
          {/* still frame of the scene: shown while three.js loads, and kept where WebGL is unavailable */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/tv/landing-poster.webp" alt="" aria-hidden className="landing-poster pointer-events-none absolute inset-0 h-full w-full object-cover object-[65%_50%]" />
          {/* grain + soft vignette so the 3D reads like a photograph */}
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_90%_at_50%_45%,transparent_55%,rgba(34,27,23,0.28))]" />

          <div className="relative z-10 flex h-full flex-col justify-between p-6 pb-24 sm:p-10 sm:pb-32 lg:p-14 lg:pb-36">
            <div className="max-w-[640px]">
              <p className="cover-in font-mono text-[10px] tracking-[0.25em] text-[#534133] uppercase">Davimaxx TV · Films &amp; series</p>
              <h1 className="cover-in mt-4 font-display text-[clamp(2.8rem,7.2vw,6.4rem)] leading-[0.9] font-medium tracking-[-0.01em] [animation-delay:80ms]">
                Films that
                <br />
                outlived <em className="font-normal">their century.</em>
              </h1>
              <p className="cover-in mt-5 max-w-[380px] text-sm leading-relaxed text-[#534133] [animation-delay:160ms]">
                Restored silent classics, open movies and new independent work. Free with ads, or rent and keep.
              </p>
            </div>

            <div className="flex flex-wrap items-end justify-between gap-6">
              <div className="cover-in flex items-center gap-3 [animation-delay:240ms]">
                <Link href="/browse/free" className="group inline-flex items-center gap-3 rounded-full bg-[#221b17] py-2 pr-2 pl-6 text-sm text-[#f2e6d8] transition hover:bg-[#534133]">
                  Start watching
                  <span className="grid h-10 w-10 place-items-center rounded-full bg-[#f2e6d8] text-[#221b17] transition group-hover:translate-x-0.5">
                    <Arrow />
                  </span>
                </Link>
                <Link href="/browse/movies" className="rounded-full border border-[#221b17]/30 px-5 py-3 text-sm backdrop-blur-sm transition hover:bg-[#221b17]/5">
                  Browse films
                </Link>
              </div>
              <p className="hidden font-mono text-[10px] tracking-[0.2em] text-[#534133] uppercase sm:block">
                {count} titles · Public domain &amp; Creative Commons
              </p>
            </div>
          </div>
        </div>

        {/* Curved panel */}
        <div className="relative -mt-16 sm:-mt-24">
          <svg viewBox="0 0 1400 120" preserveAspectRatio="none" className="block h-16 w-full sm:h-24" aria-hidden>
            <path d="M0 120 L0 70 C 260 10, 520 0, 760 40 S 1180 110, 1400 30 L1400 120 Z" fill="#6c5d50" />
            <path d="M0 70 C 260 10, 520 0, 760 40 S 1180 110, 1400 30" fill="none" stroke="#bab0a7" strokeOpacity="0.5" strokeWidth="1.5" />
          </svg>
          <div className="grid gap-10 rounded-b-[28px] bg-[#6c5d50] px-6 pt-4 pb-12 text-[#f2e6d8] sm:px-10 lg:grid-cols-12 lg:px-14">
            <div className="relative h-56 lg:col-span-4 lg:-mt-24 lg:h-72">
              <canvas ref={sculpt} className="absolute inset-0 h-full w-full" aria-hidden />
            </div>
            <div className="lg:col-span-4">
              <p className="font-mono text-[10px] tracking-[0.2em] text-[#e3d3c1]/70 uppercase">01 · Watch free</p>
              <h2 className="mt-3 font-display text-3xl leading-tight">The silent era, restored</h2>
              <p className="mt-3 text-sm leading-relaxed text-[#e3d3c1]/85">Méliès, Murnau, Feuillade and more. Every public-domain film here plays free with short ads, no account needed.</p>
              <Link href="/browse/classics" className="mt-5 inline-grid h-12 w-12 place-items-center rounded-full border border-[#f2e6d8]/40 transition hover:bg-[#f2e6d8] hover:text-[#221b17]" aria-label="See the silent classics">
                <Arrow />
              </Link>
            </div>
            <div className="lg:col-span-4">
              <p className="font-mono text-[10px] tracking-[0.2em] text-[#e3d3c1]/70 uppercase">02 · For filmmakers & composers</p>
              <h2 className="mt-3 font-display text-3xl leading-tight">Show your film or soundtrack, keep 70%</h2>
              <p className="mt-3 text-sm leading-relaxed text-[#e3d3c1]/85">Upload a short, a feature, a series or its score. Set it free, for rent or for sale, and receive 70% of what it earns.</p>
              <Link href="/studio" className="mt-5 inline-grid h-12 w-12 place-items-center rounded-full border border-[#f2e6d8]/40 transition hover:bg-[#f2e6d8] hover:text-[#221b17]" aria-label="Open Creator Studio">
                <Arrow />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
