import type { Metadata } from "next";
import { MusicFooter } from "@/components/music/MusicFooter";
import { MusicProvider } from "@/components/music/MusicProvider";
import { MusicHeader } from "@/components/music/MusicHeader";
import { PlayerBar } from "@/components/music/PlayerBar";
import { ProductSwitch } from "@/components/ProductSwitch";
import { getViewer } from "@/lib/viewer";
import { PageBackdrop } from "@/components/PageBackdrop";

export const metadata: Metadata = {
  title: { absolute: "Davimax Music — Independent artists", template: "%s · Davimax Music" },
  description: "Stream independent artists, follow them, build playlists and tip the music you love. 70% goes to the artist.",
};

export default async function MusicLayout({ children }: { children: React.ReactNode }) {
  const viewer = await getViewer();
  return (
    <MusicProvider signedIn={Boolean(viewer)}>
      <div data-theme="music" className="min-h-dvh text-white">
      <PageBackdrop product="music" />
      <MusicHeader switcher={<ProductSwitch current="music" />} />
      <main className="pb-40 lg:pl-20">{children}</main>
      <MusicFooter />
      <PlayerBar />
      </div>
    </MusicProvider>
  );
}
