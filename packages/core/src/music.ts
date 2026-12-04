/**
 * Davimax Music catalogue.
 *
 * Independent artists upload music they own. Until the first artists join, the demo catalogue is
 * public-domain Chopin recorded by Musopen and released under CC0 (no rights reserved), streamed
 * from the Internet Archive item "musopen-chopin".
 */

export interface Artist {
  id: string;
  slug: string;
  name: string;
  bio: string;
  genres: string[];
  /** Portrait, square-ish. */
  image?: string;
  /** Two colours for generated artwork. */
  from: string;
  to: string;
  verified?: boolean;
  /** Creator account that receives 70% of tips and sales (Stripe Connect). Null for public-domain catalogue. */
  creatorId?: string;
  /** Credit line for public-domain or Creative Commons recordings. */
  credit?: string;
}

export interface Album {
  id: string;
  slug: string;
  title: string;
  artistId: string;
  year: number;
  from: string;
  to: string;
}

export interface Track {
  id: string;
  slug: string;
  title: string;
  artistId: string;
  albumId: string;
  durationSec: number;
  /** Direct audio URL (MP3/AAC). Only sent to the browser when the listener may play it. */
  audioUrl: string;
  /** Music Premium only. */
  premium?: boolean;
}

export interface MusicPlaylist {
  id: string;
  slug: string;
  name: string;
  description: string;
  trackIds: string[];
  from: string;
  to: string;
}

export const MUSIC_PREMIUM = {
  id: "music-premium" as const,
  name: "Music Premium",
  priceMonthlyCents: 599,
  highlights: ["No ads between songs", "Premium releases and early drops", "Higher-quality audio", "Support the artists you play most"],
};

const ARCHIVE = "https://archive.org/download/musopen-chopin/";
const file = (name: string) => ARCHIVE + encodeURIComponent(name);
const mmss = (s: string) => {
  const [m, sec] = s.split(":").map(Number);
  return m * 60 + sec;
};

export const ARTISTS: Artist[] = [
  {
    id: "a-chopin",
    slug: "frederic-chopin",
    name: "Frédéric Chopin",
    bio: "Composer and pianist (1810–1849) who made Paris his home. Nocturnes, ballades and polonaises performed by Musopen artists and released into the public domain.",
    genres: ["Classical", "Piano"],
    image: "https://commons.wikimedia.org/wiki/Special:FilePath/Frederic_Chopin_photo.jpeg?width=900",
    from: "#534133",
    to: "#BAB0A7",
    verified: true,
    credit: "Recordings by Musopen · CC0 public domain",
  },
];

export const ALBUMS: Album[] = [
  { id: "al-nocturnes", slug: "nocturnes", title: "Nocturnes", artistId: "a-chopin", year: 1846, from: "#221B17", to: "#8A7765" },
  { id: "al-ballades", slug: "the-four-ballades", title: "The Four Ballades", artistId: "a-chopin", year: 1842, from: "#534133", to: "#C9B6A2" },
  { id: "al-dances", slug: "polonaises-and-waltzes", title: "Polonaises, Waltzes & Mazurkas", artistId: "a-chopin", year: 1843, from: "#6C5D50", to: "#BAB0A7" },
];

const T = (
  id: string,
  title: string,
  albumId: string,
  name: string,
  length: string,
  premium = false,
): Track => ({
  id,
  slug: id,
  title,
  artistId: "a-chopin",
  albumId,
  durationSec: mmss(length),
  audioUrl: file(name),
  ...(premium ? { premium: true } : {}),
});

export const TRACKS: Track[] = [
  T("nocturne-op9-2", "Nocturne Op. 9 No. 2 in E-flat major", "al-nocturnes", "Nocturne Op. 9 no. 2 in E flat major.mp3", "04:36"),
  T("nocturne-op9-1", "Nocturne Op. 9 No. 1 in B-flat minor", "al-nocturnes", "NocturneOp.9No.1InBFlatMinor.mp3", "05:37"),
  T("nocturne-op27-1", "Nocturne Op. 27 No. 1 in C-sharp minor", "al-nocturnes", "Nocturne Op. 27 no. 1 in C sharp minor.mp3", "05:52"),
  T("nocturne-op48-1", "Nocturne Op. 48 No. 1 in C minor", "al-nocturnes", "Nocturne Op. 48 no. 1 in C minor.mp3", "06:19"),
  T("nocturne-op55-2", "Nocturne Op. 55 No. 2 in E-flat major", "al-nocturnes", "Nocturne Op. 55 no. 2 in E flat major.mp3", "05:09"),
  T("nocturne-b49", "Nocturne in C-sharp minor “Lento con gran espressione”", "al-nocturnes", "Nocturne B. 49 in C sharp minor 'Lento con gran espressione' (1).mp3", "03:58"),
  T("ballade-1", "Ballade No. 1 in G minor, Op. 23", "al-ballades", "Ballade no. 1 - Op. 23.mp3", "10:13", true),
  T("ballade-2", "Ballade No. 2 in F major, Op. 38", "al-ballades", "Ballade no. 2 - Op. 38.mp3", "08:14", true),
  T("ballade-3", "Ballade No. 3 in A-flat major, Op. 47", "al-ballades", "Ballade no. 3 - Op. 47.mp3", "08:27", true),
  T("ballade-4", "Ballade No. 4 in F minor, Op. 52", "al-ballades", "Ballade no. 4 - Op. 52.mp3", "12:42", true),
  T("polonaise-heroic", "Polonaise Op. 53 “Heroic”", "al-dances", "PolonaiseOp.53InAFlatMajorheroic.mp3", "07:18"),
  T("polonaise-op26-1", "Polonaise Op. 26 No. 1", "al-dances", "PolonaiseOp.26No.1.mp3", "08:28"),
  T("fantaisie-impromptu", "Fantaisie-Impromptu Op. 66", "al-dances", "Fantasie Impromptu Op. 66.mp3", "05:26"),
  T("grande-valse", "Grande Valse Brillante Op. 18", "al-dances", "Grande Valse Brilliante Op.18 In E flat major.mp3", "05:19"),
  T("mazurka-op17-4", "Mazurka Op. 17 No. 4 in A minor", "al-dances", "Mazurka Op. 17 no. 4 in A minor.mp3", "04:59"),
  T("mazurka-op24-2", "Mazurka Op. 24 No. 2 in C major", "al-dances", "Mazurka Op. 24 no. 2 in C major.mp3", "02:12"),
];

export const PLAYLISTS: MusicPlaylist[] = [
  {
    id: "pl-late-night",
    slug: "late-night-piano",
    name: "Late Night Piano",
    description: "Slow, quiet nocturnes for the end of the day.",
    trackIds: ["nocturne-op9-2", "nocturne-b49", "nocturne-op55-2", "nocturne-op9-1", "nocturne-op27-1"],
    from: "#221B17",
    to: "#6C5D50",
  },
  {
    id: "pl-salon",
    slug: "paris-salon",
    name: "Paris Salon",
    description: "Waltzes, mazurkas and polonaises from the salons of 1840s Paris.",
    trackIds: ["grande-valse", "mazurka-op24-2", "polonaise-heroic", "fantaisie-impromptu", "mazurka-op17-4"],
    from: "#534133",
    to: "#BAB0A7",
  },
];

export const getArtist = (idOrSlug: string) => ARTISTS.find((a) => a.id === idOrSlug || a.slug === idOrSlug);
export const getAlbum = (idOrSlug: string) => ALBUMS.find((a) => a.id === idOrSlug || a.slug === idOrSlug);
export const getTrack = (id: string) => TRACKS.find((t) => t.id === id);
export const getMusicPlaylist = (slug: string) => PLAYLISTS.find((p) => p.slug === slug || p.id === slug);
export const tracksByArtist = (artistId: string) => TRACKS.filter((t) => t.artistId === artistId);
export const tracksByAlbum = (albumId: string) => TRACKS.filter((t) => t.albumId === albumId);
export const albumsByArtist = (artistId: string) => ALBUMS.filter((a) => a.artistId === artistId);

export { formatDuration } from "./format";

export function searchMusic(query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return { artists: [], tracks: [] };
  return {
    artists: ARTISTS.filter((a) => a.name.toLowerCase().includes(q) || a.genres.some((g) => g.toLowerCase().includes(q))),
    tracks: TRACKS.filter((t) => t.title.toLowerCase().includes(q)),
  };
}
