import type { Metadata } from "next";
import Link from "next/link";
import { MusicProvider } from "@/components/music/MusicProvider";
import { MusicHeader } from "@/components/music/MusicHeader";
import { PlayerBar } from "@/components/music/PlayerBar";
import { ProductSwitch } from "@/components/ProductSwitch";
import { getViewer } from "@/lib/viewer";

export const metadata: Metadata = {
  title: { absolute: "Davimax Music — Independent artists", template: "%s · Davimax Music" },
  description: "Stream independent artists, follow them, build playlists and tip the music you love. 70% goes to the artist.",
};

export default async function MusicLayout({ children }: { children: React.ReactNode }) {
  const viewer = await getViewer();
  return (
    <MusicProvider signedIn={Boolean(viewer)}>
      <MusicHeader switcher={<ProductSwitch current="music" />} />
      <main className="pb-32">{children}</main>
      <footer className="mx-auto max-w-[1400px] px-4 pb-28 text-xs text-mist/70 sm:px-8">
        © {new Date().getFullYear()} Davimax Music, a Davi Group service · Artists keep 70% of what they earn ·{" "}
        <Link href="/studio" className="underline hover:text-white">Upload your music</Link>
      </footer>
      <PlayerBar />
    </MusicProvider>
  );
}
