"use client";
// Adapted from 21st.dev "horizontal-depth-fade" (gsap ScrollTrigger).
// Changes: quoted CSS url(), optional caption per image, reduced-motion support.

import { useEffect, useRef, useState, type RefObject } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { cn } from "@/lib/utils";

gsap.registerPlugin(ScrollTrigger);

export interface HorizontalDepthFadeImage {
  src: string;
  alt?: string;
  /** optional small caption under the image */
  caption?: string;
  href?: string;
}

export interface HorizontalDepthFadeProps {
  images: HorizontalDepthFadeImage[];
  travel?: number;
  blur?: number;
  dim?: number;
  brightnessBoost?: number;
  darknessStrength?: number;
  minSaturation?: number;
  saturationStrength?: number;
  focusSpread?: number;
  scaleEffect?: number;
  scrollSensitivity?: number;
  gap?: number | string;
  itemWidth?: number;
  itemHeight?: number;
  /** Height of the scroll section in viewport units. */
  scrollLength?: number;
  scrollContainerRef?: RefObject<HTMLElement | null>;
  className?: string;
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const toCssLength = (v: number | string | undefined, fallback: string) => (typeof v === "number" ? `${v}px` : (v ?? fallback));

function computeFocusIntensity(progress: number, index: number, total: number, influence = 0.2) {
  if (total <= 1) return 0;
  const center = index / (total - 1);
  return clamp(Math.abs(progress - center) / clamp(influence, 0.04, 1), 0, 1);
}

function applyScrollSensitivity(progress: number, sensitivity: number) {
  return Math.pow(clamp(progress, 0, 1), 1 / clamp(sensitivity, 0.25, 1.6));
}

function useStripMetrics(viewportRef: RefObject<HTMLDivElement | null>, trackRef: RefObject<HTMLDivElement | null>) {
  const [maxShift, setMaxShift] = useState(0);
  useEffect(() => {
    const viewport = viewportRef.current;
    const track = trackRef.current;
    if (!viewport || !track) return;
    const update = () => setMaxShift(Math.max(0, track.scrollWidth - viewport.clientWidth));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(viewport);
    observer.observe(track);
    return () => observer.disconnect();
  }, [viewportRef, trackRef]);
  return maxShift;
}

export function HorizontalDepthFade({
  images,
  travel = 100,
  blur = 10,
  dim = 20,
  brightnessBoost = 45,
  darknessStrength = 1.35,
  minSaturation = 0,
  saturationStrength = 1.35,
  focusSpread = 0.16,
  scaleEffect = 0.09,
  scrollSensitivity = 0.6,
  gap = "1.5rem",
  itemWidth = 360,
  itemHeight = 460,
  scrollLength = 280,
  scrollContainerRef,
  className,
}: HorizontalDepthFadeProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  const b = {
    travel: clamp(travel, 0, 100),
    blur: clamp(blur, 0, 48),
    dim: clamp(dim, 0, 100),
    boost: clamp(brightnessBoost, 0, 120),
    dark: clamp(darknessStrength, 0.2, 3),
    minSat: clamp(minSaturation, 0, 100),
    satStrength: clamp(saturationStrength, 0.2, 3),
    spread: clamp(focusSpread, 0.04, 1),
    scale: clamp(scaleEffect, 0, 0.25),
    sens: clamp(scrollSensitivity, 0.25, 1.6),
    length: clamp(scrollLength, 140, 600),
  };
  const stripGap = toCssLength(gap, "1.5rem");
  const maxShift = useStripMetrics(viewportRef, trackRef);
  const effectiveShift = maxShift * (b.travel / 100);

  useEffect(() => {
    const section = sectionRef.current;
    const track = trackRef.current;
    if (!section || !track) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

    const context = gsap.context(() => {
      const cards = Array.from(track.querySelectorAll<HTMLElement>(".hbs-item"));
      const applyState = (raw: number) => {
        const p = applyScrollSensitivity(raw, b.sens);
        gsap.set(track, { x: -effectiveShift * p });
        cards.forEach((card, index) => {
          const intensity = reduced ? 0 : computeFocusIntensity(p, index, cards.length, b.spread);
          const dark = clamp(intensity * b.dark, 0, 1);
          const peak = clamp(100 + b.boost, 100, 220);
          const brightness = reduced ? 100 : b.dim + (1 - dark) * (peak - b.dim);
          const sat = b.minSat + (1 - clamp(intensity * b.satStrength, 0, 1)) * (100 - b.minSat);
          gsap.set(card, { filter: `blur(${dark * b.blur}px) brightness(${brightness}%) saturate(${sat}%)`, scale: 1 - dark * b.scale });
        });
      };
      applyState(0);
      ScrollTrigger.create({
        trigger: section,
        scroller: scrollContainerRef?.current ?? undefined,
        start: "top top",
        end: "bottom bottom",
        scrub: true,
        onUpdate: (self) => applyState(self.progress),
      });
    }, sectionRef);
    ScrollTrigger.refresh();
    return () => context.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scrollContainerRef, images, effectiveShift, b.blur, b.dim, b.boost, b.dark, b.minSat, b.satStrength, b.spread, b.scale, b.sens]);

  return (
    <section ref={sectionRef} className={cn("relative w-full", className)} style={{ height: `${b.length}vh` }}>
      <div ref={viewportRef} className="sticky top-0 h-screen w-full overflow-hidden">
        <div className="flex h-full w-full items-center">
          <div ref={trackRef} className="hbs-track flex w-max items-center px-[8vw]" style={{ gap: stripGap }}>
            {images.map((img, i) => {
              const inner = (
                <>
                  <div className="absolute inset-0 h-full w-full bg-cover bg-center" style={{ backgroundImage: `url(${JSON.stringify(img.src)})` }} role="img" aria-label={img.alt ?? `Image ${i + 1}`} />
                  {img.caption && (
                    <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#221b17]/90 to-transparent px-4 pt-10 pb-4 font-mono text-[11px] tracking-[0.15em] text-[#f2e6d8] uppercase">
                      {img.caption}
                    </figcaption>
                  )}
                </>
              );
              return (
                <figure key={i} className="hbs-item relative z-10 m-0 shrink-0 overflow-hidden rounded-xl" style={{ width: itemWidth, height: itemHeight }}>
                  {img.href ? (
                    <a href={img.href} className="block h-full w-full">
                      {inner}
                    </a>
                  ) : (
                    inner
                  )}
                </figure>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

export default HorizontalDepthFade;
