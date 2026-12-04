import type { Metadata } from "next";
import { ARTISTS, TRACKS } from "@davimax/core";
import { getEntitlements } from "@/lib/entitlements";
import { toPlayable } from "@/lib/music";
import { LibraryView } from "@/components/music/LibraryView";

export const metadata: Metadata = { title: "Your library" };

export default async function LibraryPage() {
  const tracks = toPlayable(TRACKS, await getEntitlements());
  const artists = ARTISTS.map(({ id, slug, name, from, to, image }) => ({ id, slug, name, from, to, image }));
  return (
    <div className="mx-auto max-w-[1100px] px-4 pt-10 sm:px-8">
      <h1 className="font-display text-4xl font-extrabold">Your library</h1>
      <LibraryView tracks={tracks} artists={artists} />
    </div>
  );
}
