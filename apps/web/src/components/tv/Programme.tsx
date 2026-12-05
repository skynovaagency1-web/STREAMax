import Link from "next/link";
import type { Title } from "@davimax/core";
import { credits } from "./credits";
import { img } from "@/lib/img";

const pad = (n: number) => String(n).padStart(2, "0");

/** Section opener used across the TV home: number, rule, title, note. */
export function SectionHead({ n, title, note, href }: { n: number; title: string; note?: string; href?: string }) {
  return (
    <header className="mb-6 border-t border-white/15 pt-4 sm:mb-8">
      <div className="flex items-baseline gap-4">
        <span className="font-mono text-[10px] tracking-[0.2em] text-mist">{pad(n)}</span>
        <h2 className="font-display text-3xl leading-none font-medium sm:text-4xl">{title}</h2>
        {href && (
          <Link href={href} className="ml-auto shrink-0 text-sm text-white/70 underline decoration-white/25 underline-offset-[6px] hover:text-white hover:decoration-white">
            See all
          </Link>
        )}
      </div>
      {note && <p className="mt-2 ml-[calc(2ch+1rem)] max-w-[60ch] text-sm text-mist">{note}</p>}
    </header>
  );
}

/** A printed cinema listing: one line per film, numbered, with credits in columns. */
export function Programme({ titles, n }: { titles: Title[]; n: number }) {
  if (titles.length === 0) return null;
  return (
    <section className="mx-auto max-w-[1400px] px-4 sm:px-8">
      <SectionHead n={n} title="The programme" note="Everything on this list is free to watch, legally: public-domain classics and Creative Commons films." />
      <ol className="border-b border-white/10">
        {titles.map((t, k) => {
          const c = credits(t);
          return (
            <li key={t.id} className="border-t border-white/10 first:border-t-0">
              <Link
                href={`/title/${t.slug}`}
                className="group grid grid-cols-[2.2rem_3rem_1fr_auto] items-center gap-x-4 py-3 transition-colors hover:bg-white/[0.03] sm:grid-cols-[2.5rem_3.5rem_minmax(0,1.4fr)_minmax(0,1fr)_4rem_6rem_1.5rem]"
              >
                <span className="font-mono text-[11px] text-mist">{pad(k + 1)}</span>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img(t.artwork.poster)} alt="" loading="lazy" className="aspect-[2/3] w-full bg-sand-900 object-cover grayscale-[35%] transition group-hover:grayscale-0" />
                <span className="min-w-0">
                  <span className="font-display block truncate text-xl text-white/90 group-hover:text-white sm:text-2xl">{t.name}</span>
                  <span className="block truncate text-xs text-mist sm:hidden">
                    {c.director} · {c.year}
                  </span>
                </span>
                <span className="hidden truncate text-sm text-white/70 sm:block">{c.director}</span>
                <span className="hidden font-mono text-xs text-mist sm:block">{c.year}</span>
                <span className="hidden text-xs text-mist sm:block">{c.length}</span>
                <span className="text-white/40 transition group-hover:translate-x-1 group-hover:text-white">→</span>
              </Link>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/** Three collections set like magazine departments: big still, numbered label, short line. */
export function Collections({
  n,
  items,
}: {
  n: number;
  items: { label: string; line: string; href: string; image?: string; count: number }[];
}) {
  return (
    <section className="mx-auto max-w-[1400px] px-4 sm:px-8">
      <SectionHead n={n} title="Collections" />
      <div className="grid gap-8 sm:grid-cols-3 sm:gap-6">
        {items.map((it, k) => (
          <Link key={it.href} href={it.href} className="group block">
            <div className="aspect-[4/5] overflow-hidden bg-sand-900">
              {it.image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={img(it.image)} alt="" loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.03]" />
              )}
            </div>
            <p className="mt-3 font-mono text-[9px] tracking-[0.2em] text-mist uppercase">
              Collection {pad(k + 1)} · {it.count} titles
            </p>
            <h3 className="font-display mt-1 text-2xl leading-tight">{it.label}</h3>
            <p className="mt-1 text-sm text-mist">{it.line}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}

/** Plain poster shelf: real posters, caption under each, no overlays. */
export function Shelf({ titles, n, title, note, href }: { titles: Title[]; n: number; title: string; note?: string; href?: string }) {
  if (titles.length === 0) return null;
  return (
    <section className="mx-auto max-w-[1400px] px-4 sm:px-8">
      <SectionHead n={n} title={title} note={note} href={href} />
      <div className="no-scrollbar -mx-4 flex snap-x scroll-px-4 gap-5 overflow-x-auto px-4 pb-2 sm:-mx-8 sm:scroll-px-8 sm:px-8">
        {titles.map((t) => (
          <Link key={t.id} href={`/title/${t.slug}`} className="group w-[40vw] shrink-0 snap-start sm:w-[190px]">
            <div className="aspect-[2/3] overflow-hidden bg-sand-900">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img(t.artwork.poster)} alt={t.name} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]" />
            </div>
            <p className="font-display mt-2 truncate text-lg leading-tight text-white/90 group-hover:text-white">{t.name}</p>
            <p className="truncate text-xs text-mist">
              {t.director ?? "Independent"} · {t.year}
            </p>
          </Link>
        ))}
      </div>
    </section>
  );
}
