import type { Metadata } from "next";
import { TRACKS } from "@davimax/core";
import { getEntitlements } from "@/lib/entitlements";
import { toPlayable } from "@/lib/music";
import { KaraokeBooth } from "@/components/music/KaraokeBooth";
import { KaraokeHost } from "@/components/music/host/KaraokeHost";

export const metadata: Metadata = { title: "Karaoke booth" };

/** Karaoke booth: sing over a free backing track, then download or send the take to Artist Studio. */
export default async function KaraokePage() {
  const ent = await getEntitlements();
  const tracks = toPlayable(TRACKS, ent)
    .filter((t) => t.src)
    .map((t) => ({ id: t.id, title: t.title, artist: t.artistName, durationSec: t.durationSec, src: t.src! }));
  return (
    <>
      <KaraokeHost playable={tracks.map((t) => t.id)} />
      <KaraokeBooth tracks={tracks} />
    </>
  );
}
