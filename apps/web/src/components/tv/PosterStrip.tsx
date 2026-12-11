"use client";

import { useEffect, useId, useState } from "react";
import { HorizontalDepthFade, type HorizontalDepthFadeImage } from "@/components/ui/horizontal-depth-fade";

/** Scroll-driven poster strip: the row slides sideways as you scroll, the poster in focus lights up. */
export function PosterStrip({
  posters,
  eyebrow = "Davimaxx TV · The catalogue",
  title = "Scroll through the shelf.",
  light = false,
}: {
  posters: HorizontalDepthFadeImage[];
  eyebrow?: string;
  title?: string;
  /** dark text, for the light Music pages */
  light?: boolean;
}) {
  const [small, setSmall] = useState(false);
  const hid = useId();
  useEffect(() => {
    const m = matchMedia("(max-width: 640px)");
    const u = () => setSmall(m.matches);
    u();
    m.addEventListener("change", u);
    return () => m.removeEventListener("change", u);
  }, []);
  if (posters.length < 3) return null;
  return (
    <section aria-labelledby={hid} className="relative">
      <div className="mx-auto max-w-[1400px] px-4 sm:px-8">
        <p className={`font-mono text-[10px] tracking-[0.25em] uppercase ${light ? "text-[#6c5d50]" : "text-[#bab0a7]"}`}>{eyebrow}</p>
        <h2 id={hid} data-strip-title className={`mt-1 font-display text-4xl sm:text-5xl ${light ? "text-[#221b17]" : "text-[#f2e6d8]"}`}>
          {title}
        </h2>
      </div>
      <HorizontalDepthFade
        images={posters}
        itemWidth={small ? 220 : 320}
        itemHeight={small ? 330 : 470}
        gap={small ? "1rem" : "1.75rem"}
        brightnessBoost={35}
        dim={25}
        minSaturation={15}
        focusSpread={0.22}
        blur={6}
        scaleEffect={0.11}
        scrollLength={small ? 260 : 320}
      />
    </section>
  );
}
