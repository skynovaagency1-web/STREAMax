"use client";

import { useRef } from "react";
import { Clapperboard } from "lucide-react";
import { LiquidGlassWordmarkFooter } from "@/components/ui/liquid-glass-wordmark-footer";
import { LegalLinks } from "@/components/LegalLinks";

const PHOTO = "/tv/landing-poster.webp"; // same-origin, so the 3D wordmark can refract it
const SHADE = "rgba(34,27,23,.45)";

/** Davimaxx TV footer: liquid-glass panel and 3D glass "Davimaxx" wordmark over the sand seascape. */
export function TvFooter() {
  const photo = useRef<HTMLDivElement>(null);
  return (
    <div className="tv-footer relative isolate mt-16 overflow-hidden">
      <div ref={photo} className="absolute inset-0 -z-20 bg-cover bg-[position:50%_35%]" style={{ backgroundImage: `url("${PHOTO}")` }} aria-hidden />
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-[#171210] via-[#221b17]/40 to-[#221b17]/60" aria-hidden />
      <div className="mx-auto w-[min(1120px,calc(100%-48px))] pt-28 pb-6 sm:w-[min(1120px,calc(100%-96px))] sm:pt-36">
        <LiquidGlassWordmarkFooter
          wordmark="Davimaxx"
          brand="Davimaxx TV"
          brandHref="/"
          brandIcon={<Clapperboard className="text-[#f2e6d8]" />}
          title="Films that outlived their century."
          description="Restored silent classics, open movies and new independent work. Free with ads, or rent and keep."
          theme="dark"
          accent="#cdb69e"
          glass={{ blur: 18, opacity: 0.22, saturation: 1.1, edge: 0.75, distortion: 32, tint: "#6c5d50" }}
          refractionImage={PHOTO}
          refractionTargetRef={photo}
          refractionOverlay={SHADE}
          groups={[
            { title: "Watch", links: [{ label: "Watch free", href: "/browse/free" }, { label: "Films", href: "/browse/movies" }, { label: "Series", href: "/browse/series" }, { label: "Search", href: "/search" }] },
            { title: "Davimaxx", links: [{ label: "Plans", href: "/plans" }, { label: "Davimaxx Music", href: "/music" }, { label: "About us", href: "/about" }, { label: "FAQ", href: "/faq" }, { label: "Contact", href: "/contact" }] },
            { title: "Creators", links: [{ label: "Become a creator", href: "/creators" }, { label: "Creator Studio", href: "/studio" }] },
          ]}
          copyright={`© ${new Date().getFullYear()} Davimaxx, a Davi Group service`}
          tagline="Made in France."
        />
        <div className="px-2 text-[#e3d3c1]/80 [&_a:hover]:text-[#f2e6d8] [&_button:hover]:text-[#f2e6d8] [&_nav]:text-[#e3d3c1]/80">
          <LegalLinks />
          <p className="mt-3 text-xs text-[#e3d3c1]/55">Free films are public domain or Creative Commons; demo titles are placeholders.</p>
        </div>
      </div>
    </div>
  );
}
