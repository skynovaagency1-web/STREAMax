"use client";

import { useEffect, useState } from "react";
import { HorizontalDepthFade, type HorizontalDepthFadeImage } from "@/components/ui/horizontal-depth-fade";

/** Scroll-driven poster strip: the row slides sideways as you scroll, the poster in focus lights up. */
export function PosterStrip({ posters }: { posters: HorizontalDepthFadeImage[] }) {
  const [small, setSmall] = useState(false);
  useEffect(() => {
    const m = matchMedia("(max-width: 640px)");
    const u = () => setSmall(m.matches);
    u();
    m.addEventListener("change", u);
    return () => m.removeEventListener("change", u);
  }, []);
  if (posters.length < 3) return null;
  return (
    <section aria-labelledby="strip-h" className="relative">
      <div className="mx-auto max-w-[1400px] px-4 sm:px-8">
        <p className="font-mono text-[10px] tracking-[0.25em] text-[#bab0a7] uppercase">Davimax TV · The catalogue</p>
        <h2 id="strip-h" className="mt-1 font-display text-4xl text-[#f2e6d8] sm:text-5xl">
          Scroll through the shelf.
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
