"use client";

import { useRef } from "react";
import { Music2 } from "lucide-react";
import { LiquidGlassWordmarkFooter } from "@/components/ui/liquid-glass-wordmark-footer";
import { LegalLinks } from "@/components/LegalLinks";

const PHOTO = "/bg/sand-room.webp"; // same-origin, so the 3D wordmark can refract it
const SHADE = "rgba(242,230,216,.18)";

/** Davimaxx Music footer: liquid-glass panel and 3D glass "Davimaxx" wordmark over the sand room. */
export function MusicFooter() {
  const photo = useRef<HTMLDivElement>(null);
  return (
    <div className="music-footer relative isolate mt-10 overflow-hidden pb-48 md:pb-28">
      <div ref={photo} className="absolute inset-0 -z-20 bg-cover bg-[position:50%_60%]" style={{ backgroundImage: `url("${PHOTO}")` }} aria-hidden />
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-transparent via-[#f2e6d8]/10 to-[#e3d3c1]/30" aria-hidden />
      <div className="mx-auto w-[min(1120px,calc(100%-48px))] pt-24 pb-6 sm:w-[min(1120px,calc(100%-96px))] sm:pt-32 lg:pl-16">
        <LiquidGlassWordmarkFooter
          wordmark="Davimaxx"
          brand="Davimaxx Music"
          brandHref="/music"
          brandIcon={<Music2 className="text-[#221b17]" />}
          title="Independent music. Artists keep 70%."
          description="Stream, follow, build playlists and tip the music you love."
          theme="light"
          accent="#534133"
          glass={{ blur: 16, opacity: 0.2, saturation: 1.15, edge: 0.85, distortion: 30, tint: "#f2e6d8" }}
          refractionImage={PHOTO}
          refractionTargetRef={photo}
          refractionOverlay={SHADE}
          groups={[
            { title: "Listen", links: [{ label: "For you", href: "/music" }, { label: "Search", href: "/music/search" }, { label: "Library", href: "/music/library" }, { label: "Karaoke", href: "/music/karaoke" }] },
            { title: "Davimaxx", links: [{ label: "Music Premium", href: "/music/premium" }, { label: "My music", href: "/music/me" }, { label: "Davimaxx TV", href: "/" }, { label: "About us", href: "/about" }, { label: "FAQ", href: "/faq" }, { label: "Contact", href: "/contact" }] },
            { title: "Artists", links: [{ label: "Join as an artist", href: "/join?kind=artist" }, { label: "Upload your music", href: "/music/studio" }, { label: "Artist Studio", href: "/music/studio#upload" }] },
          ]}
          copyright={`© ${new Date().getFullYear()} Davimaxx Music, a Davi Group service`}
          tagline="Made in France."
        />
        <div className="px-2 text-[#534133] [&_nav]:text-[#534133]">
          <LegalLinks />
        </div>
      </div>
    </div>
  );
}
