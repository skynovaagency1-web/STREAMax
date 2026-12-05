"use client";

import Link from "next/link";
import { useState } from "react";
import type { Title } from "@davimax/core";
import { credits } from "./credits";
import { img } from "@/lib/img";

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * TV home cover, laid out like the opening spread of a film magazine:
 * the text column on the left, one framed still on the right with a printed caption.
 * No glow, blur or particles: the film still does the work.
 */
export function TvCover({ titles, date }: { titles: Title[]; date: string }) {
  const [i, setI] = useState(0);
  if (titles.length === 0) return null;
  const t = titles[i];
  const c = credits(t);
  const go = (d: number) => setI((k) => (k + d + titles.length) % titles.length);
  const others = titles.map((x, k) => ({ x, k })).filter(({ k }) => k !== i).slice(0, 3);

  return (
    <section className="mx-auto max-w-[1400px] px-4 pt-6 sm:px-8 lg:pt-4">
      {/* Masthead line */}
      <div className="flex items-center justify-between border-b border-white/15 pb-3 font-mono text-[10px] tracking-[0.2em] text-mist uppercase">
        <span>Davimax TV · Tonight<span className="hidden sm:inline">&apos;s programme</span></span>
        <span className="hidden sm:inline">{date}</span>
        <span>
          N° {pad(i + 1)} / {pad(titles.length)}
        </span>
      </div>

      <div className="grid gap-8 pt-8 lg:grid-cols-12 lg:gap-12">
        {/* Still */}
        <figure className="lg:order-2 lg:col-span-7">
          <Link href={`/title/${t.slug}`} className="group relative block aspect-[4/3] overflow-hidden bg-sand-900 lg:aspect-[16/11]">
            {titles.map((x, k) => {
              const src = img(x.artwork.backdrop ?? x.artwork.poster);
              return src ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={x.id}
                  src={src}
                  alt={k === i ? `Still from ${x.name}` : ""}
                  loading={k === 0 ? "eager" : "lazy"}
                  className={`absolute inset-0 h-full w-full object-cover transition-[opacity,transform] duration-700 ease-out group-hover:scale-[1.015] ${k === i ? "opacity-100" : "opacity-0"}`}
                />
              ) : null;
            })}
          </Link>
          <figcaption className="mt-3 flex items-start justify-between gap-6 text-xs text-mist">
            <span>
              <span className="font-mono tracking-[0.15em] uppercase">Fig. {pad(i + 1)}</span>
              <span className="mx-2 text-white/25">|</span>
              <em className="font-display text-sm text-white/80 not-italic">{t.name}</em>, {c.director}, {c.year}.{" "}
              {t.source.type === "public-domain" ? "Public domain." : t.source.type === "creative-commons" ? `${t.source.license}, ${t.source.credit}.` : ""}
            </span>
            <span className="flex shrink-0 gap-1">
              <button aria-label="Previous film" onClick={() => go(-1)} className="grid h-8 w-8 place-items-center border border-white/15 hover:border-white/50 hover:text-white">
                ←
              </button>
              <button aria-label="Next film" onClick={() => go(1)} className="grid h-8 w-8 place-items-center border border-white/15 hover:border-white/50 hover:text-white">
                →
              </button>
            </span>
          </figcaption>
        </figure>

        {/* Text column */}
        <div className="flex flex-col lg:order-1 lg:col-span-5">
          <p className="font-mono text-[10px] tracking-[0.25em] text-amber uppercase">
            {t.kind === "series" ? "Series" : "Feature"} · {t.minPlan === "free" ? "Free to watch" : "Premium"}
          </p>
          <h1 key={t.id} className="cover-in font-display mt-4 text-[clamp(3rem,6.4vw,6.5rem)] leading-[0.92] font-medium tracking-[-0.01em] text-balance">
            {t.name}
          </h1>
          <p key={`${t.id}-s`} className="cover-in mt-6 max-w-[44ch] text-[15px] leading-relaxed text-white/75">
            {t.synopsis}
          </p>

          <dl className="mt-8 grid grid-cols-2 border-t border-white/15 text-sm">
            {[
              ["Directed by", c.director],
              ["Year", c.year],
              ["Length", c.length],
              ["Genre", c.genre],
            ].map(([k, v]) => (
              <div key={k} className="border-b border-white/15 py-3 pr-4">
                <dt className="font-mono text-[9px] tracking-[0.2em] text-mist uppercase">{k}</dt>
                <dd className="mt-1 truncate text-white/90">{v}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-8 flex flex-wrap items-center gap-5">
            <Link href={`/watch/${t.slug}`} className="inline-flex items-center gap-3 bg-sand-200 px-6 py-3 text-sm font-medium text-sand-900 transition hover:bg-sand-50">
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor"><path d="M7 5v14l12-7Z" /></svg>
              Watch now
            </Link>
            <Link href={`/title/${t.slug}`} className="text-sm text-white/80 underline decoration-white/30 underline-offset-[6px] hover:decoration-white">
              {t.kind === "series" ? "About the series" : "About the film"}
            </Link>
          </div>

          {others.length > 0 && (
            <div className="mt-auto pt-10">
              <p className="font-mono text-[9px] tracking-[0.2em] text-mist uppercase">Also tonight</p>
              <ul className="mt-3 divide-y divide-white/10 border-y border-white/10">
                {others.map(({ x, k }) => (
                  <li key={x.id}>
                    <button onClick={() => setI(k)} className="group flex w-full items-center gap-4 py-2.5 text-left">
                      <span className="font-mono text-[10px] text-mist">{pad(k + 1)}</span>
                      <span className="font-display text-lg text-white/85 group-hover:text-white">{x.name}</span>
                      <span className="ml-auto text-xs text-mist">{x.year}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
