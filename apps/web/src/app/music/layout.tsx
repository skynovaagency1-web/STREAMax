import type { Metadata } from "next";
import { MusicFooter } from "@/components/music/MusicFooter";
import { MusicHeader } from "@/components/music/MusicHeader";
import { PlayerBar } from "@/components/music/PlayerBar";
import { ProductSwitch } from "@/components/ProductSwitch";
import { PageBackdrop } from "@/components/PageBackdrop";

export const metadata: Metadata = {
  title: { absolute: "Davimaxx Music — Independent artists", template: "%s · Davimaxx Music" },
  description: "Stream independent artists, follow them, build playlists and tip the music you love. 70% goes to the artist.",
};

export default function MusicLayout({ children }: { children: React.ReactNode }) {
  return (
      <div data-theme="music" className="min-h-dvh text-white">
      <PageBackdrop product="music" />
      <MusicHeader switcher={<ProductSwitch current="music" />} />
      <main className="pb-40 lg:pl-20">{children}</main>
      <MusicFooter />
      <PlayerBar />
      </div>
  );
}
