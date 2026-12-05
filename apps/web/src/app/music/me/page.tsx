import type { Metadata } from "next";
import { ALBUMS, ARTISTS, PLAYLISTS, TRACKS, tracksByAlbum } from "@davimax/core";
import { getEntitlements } from "@/lib/entitlements";
import { toPlayable } from "@/lib/music";
import { getViewer } from "@/lib/viewer";
import { MeView } from "@/components/music/MeView";

export const metadata: Metadata = { title: "My account" };

/** The listener's personal space: profile, playlists, albums, likes, artists followed, settings. */
export default async function MePage() {
  const [ent, viewer] = await Promise.all([getEntitlements(), getViewer()]);
  const tracks = toPlayable(TRACKS, ent);
  const artists = ARTISTS.map(({ id, slug, name, from, to, image }) => ({ id, slug, name, from, to, image }));
  const albums = ALBUMS.map((a) => ({
    id: a.id, slug: a.slug, title: a.title, year: a.year, from: a.from, to: a.to,
    artist: ARTISTS.find((x) => x.id === a.artistId)?.name ?? "",
    image: ARTISTS.find((x) => x.id === a.artistId)?.image,
    count: tracksByAlbum(a.id).length,
  }));
  const curated = PLAYLISTS.map(({ id, slug, name, description, from, to, trackIds }) => ({ id, slug, name, description, from, to, count: trackIds.length }));
  return (
    <MeView
      tracks={tracks}
      artists={artists}
      albums={albums}
      curated={curated}
      email={viewer?.email ?? null}
      musicPremium={Boolean(viewer?.musicPremium)}
    />
  );
}
