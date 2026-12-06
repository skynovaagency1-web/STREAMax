"use client";

import Link from "next/link";
import { useState } from "react";

export type AccordionImage = {
  id: string;
  title: string;
  /** short line shown when the panel is open */
  line?: string;
  imageUrl?: string;
  /** CSS background shown under (or instead of) the image, e.g. a gradient. */
  background?: string;
  href?: string;
};

const FALLBACK = "radial-gradient(circle at 30% 20%, #8a7765, #221b17 75%)";

/**
 * Image accordion (adapted from 21st.dev "interactive-image-accordion"): a row of tall
 * panels; the hovered / focused / tapped one opens wide and shows its caption, the others
 * shrink to slim strips with a vertical label. Sand palette, works with touch and keyboard.
 */
function AccordionItem({ item, active, onActivate }: { item: AccordionImage; active: boolean; onActivate: () => void }) {
  const body = (
    <>
      {item.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={item.imageUrl}
          alt=""
          loading="lazy"
          className={`absolute inset-0 h-full w-full object-cover transition duration-700 ${active ? "scale-100" : "scale-110 grayscale-[.4]"}`}
          onError={(e) => ((e.currentTarget as HTMLImageElement).style.display = "none")}
        />
      ) : null}
      <span className={`absolute inset-0 transition duration-700 ${active ? "bg-gradient-to-t from-[#221b17]/90 via-[#221b17]/25 to-transparent" : "bg-[#221b17]/55"}`} />
      <span
        className={`absolute whitespace-nowrap font-display text-[#f2e6d8] transition-all duration-500 ease-in-out ${
          active ? "bottom-16 left-6 rotate-0 text-3xl" : "bottom-24 left-1/2 -translate-x-1/2 rotate-90 text-sm sm:text-lg origin-center"
        }`}
      >
        {item.title}
      </span>
      {item.line && (
        <span className={`absolute right-6 bottom-6 left-6 line-clamp-2 text-sm text-[#e3d3c1]/85 transition duration-500 ${active ? "translate-y-0 opacity-100 delay-200" : "translate-y-2 opacity-0"}`}>
          {item.line}
        </span>
      )}
    </>
  );
  const cls = `relative h-[420px] min-w-[30px] sm:min-w-[52px] overflow-hidden rounded-2xl ring-1 ring-[#cdb69e]/15 outline-none transition-[flex-grow] duration-700 ease-in-out focus-visible:ring-2 focus-visible:ring-[#e3d3c1] sm:h-[460px] ${
    active ? "grow-[12] sm:grow-[7]" : "grow"
  } basis-0`;
  const handlers = {
    onMouseEnter: onActivate,
    onFocus: onActivate,
    style: { background: item.background ?? FALLBACK },
    "aria-label": item.title,
  };
  return item.href ? (
    <Link
      href={item.href}
      className={cls}
      {...handlers}
      onClick={(e) => {
        if (!active) {
          // first tap on touch screens opens the panel, second tap follows the link
          e.preventDefault();
          onActivate();
        }
      }}
    >
      {body}
    </Link>
  ) : (
    <button type="button" className={`${cls} text-left`} {...handlers} onClick={onActivate}>
      {body}
    </button>
  );
}

export function LandingAccordionItem({
  items,
  eyebrow,
  title,
  text,
  cta,
  initial = 0,
}: {
  items: AccordionImage[];
  eyebrow?: string;
  title: string;
  text?: string;
  cta?: { label: string; href: string };
  initial?: number;
}) {
  const [active, setActive] = useState(Math.min(initial, items.length - 1));
  return (
    <section className="mx-auto max-w-[1400px] px-3 sm:px-6">
      <div className="flex flex-col items-center gap-10 rounded-[28px] bg-[radial-gradient(120%_90%_at_10%_10%,#3a2f28_0%,#221b17_60%,#171210_100%)] p-6 ring-1 ring-[#cdb69e]/15 sm:p-10 lg:flex-row lg:gap-12">
        <div className="w-full text-center lg:w-[38%] lg:text-left">
          {eyebrow && <p className="font-mono text-[10px] tracking-[0.25em] text-[#bab0a7] uppercase">{eyebrow}</p>}
          <h2 className="mt-2 font-display text-4xl leading-[1.05] text-[#f2e6d8] sm:text-5xl">{title}</h2>
          {text && <p className="mx-auto mt-5 max-w-md text-base text-[#e3d3c1]/80 lg:mx-0">{text}</p>}
          {cta && (
            <Link href={cta.href} className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#e3d3c1] px-6 py-3 text-sm font-medium text-[#221b17] transition hover:bg-[#f2e6d8]">
              {cta.label}
            </Link>
          )}
        </div>
        <div className="flex w-full gap-1.5 sm:gap-4 lg:w-[62%]">
          {items.map((item, i) => (
            <AccordionItem key={item.id} item={item} active={i === active} onActivate={() => setActive(i)} />
          ))}
        </div>
      </div>
    </section>
  );
}

export default LandingAccordionItem;
