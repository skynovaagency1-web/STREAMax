"use client";

import {
  ContainerScrollAnimation,
  ContainerScrollInsetX,
  ContainerScrollScale,
  ContainerScrollTranslate,
} from "@/components/ui/scroll-trigger-animations";

/**
 * Scroll-driven wall of film stills (21st.dev scroll-trigger-animations): the frame opens
 * from the sides and settles from a zoom while three columns drift at different speeds.
 */
export function StillsGallery({ stills }: { stills: string[] }) {
  if (stills.length < 3) return null;
  const col = (k: number) => Array.from({ length: 4 }, (_, i) => stills[(k * 4 + i) % stills.length]);
  const Img = ({ src }: { src: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" loading="lazy" className="aspect-[4/2.5] w-full rounded-xl object-cover [filter:sepia(.35)_saturate(.8)]" />
  );
  return (
    <section aria-label="Film stills" className="mx-auto max-w-[1400px] px-3 sm:px-6">
      <div className="px-1 pb-6">
        <p className="font-mono text-[10px] tracking-[0.25em] text-[#bab0a7] uppercase">Davimaxx TV · In the frame</p>
        <h2 className="mt-1 font-display text-4xl text-[#f2e6d8] sm:text-5xl">A century of cinema, still by still.</h2>
      </div>
      <ContainerScrollAnimation className="overflow-hidden rounded-[28px]" spacerClass="h-40">
        <ContainerScrollTranslate className="relative h-[80dvh]" yRange={[0, 160]}>
          <ContainerScrollInsetX className="relative h-full" insetRange={[64, 0]} inputRange={[0, 0.6]}>
            <ContainerScrollScale className="flex h-full gap-2 overflow-hidden bg-[#221b17] px-3 sm:px-6" scaleRange={[1.2, 1]} inputRange={[0, 0.8]}>
              <ContainerScrollTranslate yRange={["0%", "-10%"]} className="flex flex-1 flex-col gap-2">
                {col(0).map((s, i) => <Img key={i} src={s} />)}
              </ContainerScrollTranslate>
              <ContainerScrollTranslate yRange={["0%", "20%"]} className="relative mt-[-20%] flex flex-1 flex-col gap-2">
                {col(1).map((s, i) => <Img key={i} src={s} />)}
              </ContainerScrollTranslate>
              <ContainerScrollTranslate yRange={["0%", "-10%"]} className="hidden flex-1 flex-col gap-2 md:flex">
                {col(2).map((s, i) => <Img key={i} src={s} />)}
              </ContainerScrollTranslate>
            </ContainerScrollScale>
          </ContainerScrollInsetX>
        </ContainerScrollTranslate>
      </ContainerScrollAnimation>
    </section>
  );
}
