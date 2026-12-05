import "server-only";
import { getAlbum, getArtist, trackAccess, type Entitlements, type Track } from "@davimax/core";

/** A track as the browser sees it. `src` is null when the listener may not play it (decided here, on the server). */
export interface PlayableTrack {
  id: string;
  title: string;
  artistName: string;
  artistSlug: string;
  albumTitle: string;
  albumSlug: string;
  durationSec: number;
  premium: boolean;
  src: string | null;
  from: string;
  to: string;
  image?: string;
  /** Artist genres, used to pick the "Now playing" scene. */
  genres: string[];
  /** Artist gender, for the particle portrait. */
  gender?: "male" | "female";
}

export function toPlayable(tracks: Track[], e: Entitlements): PlayableTrack[] {
  return tracks.map((t) => {
    const artist = getArtist(t.artistId)!;
    const album = getAlbum(t.albumId)!;
    return {
      id: t.id,
      title: t.title,
      artistName: artist.name,
      artistSlug: artist.slug,
      albumTitle: album.title,
      albumSlug: album.slug,
      durationSec: t.durationSec,
      premium: Boolean(t.premium),
      src: trackAccess(e, t) ? t.audioUrl : null,
      from: album.from,
      to: album.to,
      image: artist.image,
      genres: artist.genres,
      gender: artist.gender,
    };
  });
}
