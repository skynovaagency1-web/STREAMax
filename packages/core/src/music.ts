/**
 * Davimax Music catalogue.
 *
 * Independent artists upload music they own. Until the first artists join, the catalogue is
 * openly licensed music (Kevin MacLeod CC BY 4.0, Komiku CC0) plus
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
  /** Picks the particle portrait in the "Now playing" stage. */
  gender?: "male" | "female";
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
// Kimiko Ishizaka's crowdfunded Bach recordings, released under CC0 (archive.org items below).
const GOLDBERG = "https://archive.org/download/OpenGoldbergVariations/";
const FUGUE = "https://archive.org/download/pandacd-715-js-bach-the-art-of-the-fugue-kunst-der-fuge-bwv-1080/";
// Kevin MacLeod (incompetech.com), CC BY: jazz, funk and contemporary samplers on archive.org.
const KM_JAZZ = "https://archive.org/download/Jazz_Sampler-9619/";
const KM_FUNK = "https://archive.org/download/Funk_Sampler-9613/";
const KM_CONTEMPORARY = "https://archive.org/download/Contemporary_Sampler-9616/";
// Komiku, released by the artist under CC0.
const KOMIKU_HELICE = "https://archive.org/download/Komiku-HeliceAwesomeDanceAdventure/";
const KOMIKU_TALE = "https://archive.org/download/Komiku-TaleOnTheLate/";
const mmss = (s: string) => {
  const [m, sec] = s.split(":").map(Number);
  return m * 60 + sec;
};

export const ARTISTS: Artist[] = [
  {
    id: "a-chopin",
    slug: "frederic-chopin",
    name: "Frédéric Chopin",
    gender: "male",
    bio: "Composer and pianist (1810–1849) who made Paris his home. Nocturnes, ballades and polonaises performed by Musopen artists and released into the public domain.",
    genres: ["Classical", "Piano"],
    image: "https://commons.wikimedia.org/wiki/Special:FilePath/Frederic_Chopin_photo.jpeg?width=960",
    from: "#534133",
    to: "#BAB0A7",
    verified: true,
    credit: "Recordings by Musopen · CC0 public domain",
  },
  {
    id: "a-bach",
    slug: "johann-sebastian-bach",
    name: "Johann Sebastian Bach",
    gender: "male",
    bio: "Composer and organist (1685–1750) from Leipzig. The Goldberg Variations and The Art of the Fugue, played on piano by Kimiko Ishizaka and given to the public domain.",
    genres: ["Baroque", "Piano"],
    image: "https://commons.wikimedia.org/wiki/Special:FilePath/Johann_Sebastian_Bach.jpg?width=960",
    from: "#3c2a21",
    to: "#9A8875",
    verified: true,
    credit: "Performed by Kimiko Ishizaka · Open Goldberg & Art of the Fugue · CC0 public domain",
  },
  {
    id: "a-kevin-macleod",
    slug: "kevin-macleod",
    name: "Kevin MacLeod",
    bio: "American composer behind incompetech.com, one of the most-played libraries of free music: jazz, funk, lounge and film-style scores, all released under Creative Commons.",
    genres: ["Jazz", "Funk", "Lounge"],
    image: KM_JAZZ + "Jazz_Sampler-9619.jpg",
    from: "#3c2a21",
    to: "#CDB69E",
    verified: true,
    credit: "Kevin MacLeod (incompetech.com) · Licensed under Creative Commons: By Attribution 4.0",
  },
  {
    id: "a-komiku",
    slug: "komiku",
    name: "Komiku",
    bio: "French independent composer of bright electronic and chiptune soundtracks for games and videos, who gives every release to the public domain.",
    genres: ["Electronic", "Chiptune", "Lo-fi"],
    from: "#534133",
    to: "#E3D3C1",
    verified: true,
    credit: "Komiku · CC0 public domain",
  },
];

export const ALBUMS: Album[] = [
  { id: "al-nocturnes", slug: "nocturnes", title: "Nocturnes", artistId: "a-chopin", year: 1846, from: "#221B17", to: "#8A7765" },
  { id: "al-ballades", slug: "the-four-ballades", title: "The Four Ballades", artistId: "a-chopin", year: 1842, from: "#534133", to: "#C9B6A2" },
  { id: "al-dances", slug: "polonaises-and-waltzes", title: "Polonaises, Waltzes & Mazurkas", artistId: "a-chopin", year: 1843, from: "#6C5D50", to: "#BAB0A7" },
  { id: "al-goldberg", slug: "goldberg-variations", title: "Goldberg Variations", artistId: "a-bach", year: 1741, from: "#221B17", to: "#CDB69E" },
  { id: "al-fugue", slug: "the-art-of-the-fugue", title: "The Art of the Fugue", artistId: "a-bach", year: 1750, from: "#3c2a21", to: "#8A7765" },
  { id: "al-km-jazz", slug: "jazz-sampler", title: "Jazz Sampler", artistId: "a-kevin-macleod", year: 2011, from: "#221B17", to: "#CDB69E" },
  { id: "al-km-funk", slug: "funk-sampler", title: "Funk Sampler", artistId: "a-kevin-macleod", year: 2011, from: "#534133", to: "#E3D3C1" },
  { id: "al-km-contemporary", slug: "contemporary-sampler", title: "Contemporary Sampler", artistId: "a-kevin-macleod", year: 2011, from: "#3c2a21", to: "#9A8875" },
  { id: "al-komiku-helice", slug: "helice-awesome-dance-adventure", title: "Hélice Awesome Dance Adventure", artistId: "a-komiku", year: 2018, from: "#534133", to: "#F2E6D8" },
  { id: "al-komiku-tale", slug: "tale-on-the-late", title: "Tale on the Late", artistId: "a-komiku", year: 2018, from: "#221B17", to: "#BAB0A7" },
];

const T = (
  id: string,
  title: string,
  albumId: string,
  name: string,
  length: string,
  premium = false,
  artistId = "a-chopin",
  base = ARCHIVE,
): Track => ({
  id,
  slug: id,
  title,
  artistId,
  albumId,
  durationSec: mmss(length),
  audioUrl: base === ARCHIVE ? file(name) : base + encodeURIComponent(name),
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
  T("goldberg-aria", "Aria", "al-goldberg", "Kimiko Ishizaka - J.S. Bach- -Open- Goldberg Variations, BWV 988 (Piano) - 01 Aria.mp3", "04:59", false, "a-bach", GOLDBERG),
  T("goldberg-var-1", "Variation 1", "al-goldberg", "Kimiko Ishizaka - J.S. Bach- -Open- Goldberg Variations, BWV 988 (Piano) - 02 Variatio 1 a 1 Clav..mp3", "01:55", false, "a-bach", GOLDBERG),
  T("goldberg-var-3", "Variation 3 · Canon at the unison", "al-goldberg", "Kimiko Ishizaka - J.S. Bach- -Open- Goldberg Variations, BWV 988 (Piano) - 04 Variatio 3 a 1 Clav. Canone all Unisuono.mp3", "01:56", false, "a-bach", GOLDBERG),
  T("goldberg-var-5", "Variation 5", "al-goldberg", "Kimiko Ishizaka - J.S. Bach- -Open- Goldberg Variations, BWV 988 (Piano) - 06 Variatio 5 a 1 ovvero 2 Clav..mp3", "01:34", false, "a-bach", GOLDBERG),
  T("goldberg-var-7", "Variation 7", "al-goldberg", "Kimiko Ishizaka - J.S. Bach- -Open- Goldberg Variations, BWV 988 (Piano) - 08 Variatio 7 a 1 ovvero 2 Clav..mp3", "02:12", false, "a-bach", GOLDBERG),
  T("goldberg-var-13", "Variation 13", "al-goldberg", "Kimiko Ishizaka - J.S. Bach- -Open- Goldberg Variations, BWV 988 (Piano) - 14 Variatio 13 a 2 Clav..mp3", "04:14", false, "a-bach", GOLDBERG),
  T("goldberg-var-15", "Variation 15 · Canon at the fifth", "al-goldberg", "KimikoIshizaka-J.s.Bach--open-GoldbergVariationsBwv988piano-16Variatio15A1Clav.CanoneAllaQuinta.mp3", "04:32", false, "a-bach", GOLDBERG),
  T("goldberg-var-16", "Variation 16 · Ouverture", "al-goldberg", "KimikoIshizaka-J.s.Bach--open-GoldbergVariationsBwv988piano-17Variatio16A1Clav.Ouverture.mp3", "03:08", false, "a-bach", GOLDBERG),
  T("goldberg-var-25", "Variation 25 · Black Pearl", "al-goldberg", "KimikoIshizaka-J.s.Bach--open-GoldbergVariationsBwv988piano-26Variatio25A2Clav..mp3", "09:18", true, "a-bach", GOLDBERG),
  T("goldberg-var-30", "Variation 30 · Quodlibet", "al-goldberg", "KimikoIshizaka-J.s.Bach--open-GoldbergVariationsBwv988piano-30Variatio30A1Clav.Quodlibet.mp3", "02:01", false, "a-bach", GOLDBERG),
  T("goldberg-aria-da-capo", "Aria da capo", "al-goldberg", "KimikoIshizaka-J.s.Bach--open-GoldbergVariationsBwv988piano-31AriaDaCapoEFine.mp3", "02:50", false, "a-bach", GOLDBERG),
  T("fugue-contrapunctus-1", "Contrapunctus 1", "al-fugue", "Kimiko Ishizaka - J.S. Bach- The Art of the Fugue (Kunst der Fuge), BWV 1080 - 01 Contrapunctus 1.mp3", "03:05", false, "a-bach", FUGUE),
  T("fugue-contrapunctus-2", "Contrapunctus 2", "al-fugue", "Kimiko Ishizaka - J.S. Bach- The Art of the Fugue (Kunst der Fuge), BWV 1080 - 02 Contrapunctus 2.mp3", "02:36", false, "a-bach", FUGUE),
  T("fugue-contrapunctus-3", "Contrapunctus 3", "al-fugue", "Kimiko Ishizaka - J.S. Bach- The Art of the Fugue (Kunst der Fuge), BWV 1080 - 03 Contrapunctus 3.mp3", "02:37", false, "a-bach", FUGUE),
  T("fugue-contrapunctus-5", "Contrapunctus 5", "al-fugue", "Kimiko Ishizaka - J.S. Bach- The Art of the Fugue (Kunst der Fuge), BWV 1080 - 05 Contrapunctus 5.mp3", "03:24", false, "a-bach", FUGUE),
  T("fugue-contrapunctus-6", "Contrapunctus 6 · in French style", "al-fugue", "Kimiko Ishizaka - J.S. Bach- The Art of the Fugue (Kunst der Fuge), BWV 1080 - 06 Contrapunctus 6 a 4 in Stylo Francese.mp3", "05:47", false, "a-bach", FUGUE),
  T("fugue-contrapunctus-9", "Contrapunctus 9 · at the twelfth", "al-fugue", "Kimiko Ishizaka - J.S. Bach- The Art of the Fugue (Kunst der Fuge), BWV 1080 - 09 Contrapunctus 9 a 4 Alla Duodecima.mp3", "02:36", false, "a-bach", FUGUE),
  T("fugue-canon-octave", "Canon at the octave", "al-fugue", "Kimiko Ishizaka - J.S. Bach- The Art of the Fugue (Kunst der Fuge), BWV 1080 - 17 Canon Alla Ottava.mp3", "02:19", false, "a-bach", FUGUE),
  T("fugue-three-subjects", "Fugue on three subjects", "al-fugue", "Kimiko Ishizaka - J.S. Bach- The Art of the Fugue (Kunst der Fuge), BWV 1080 - 20 Fuga a3 Soggetti (completion by Pianist).mp3", "09:04", true, "a-bach", FUGUE),
  // Kevin MacLeod · CC BY 4.0
  T("km-acid-jazz", "Acid Jazz", "al-km-jazz", "Kevin_MacLeod_-_AcidJazz.mp3", "03:32", false, "a-kevin-macleod", KM_JAZZ),
  T("km-as-i-figure", "As I Figure", "al-km-jazz", "Kevin_MacLeod_-_As_I_Figure.mp3", "03:40", false, "a-kevin-macleod", KM_JAZZ),
  T("km-backed-vibes", "Backed Vibes", "al-km-jazz", "Kevin_MacLeod_-_Backed_Vibes_Clean.mp3", "03:52", false, "a-kevin-macleod", KM_JAZZ),
  T("km-night-on-the-docks", "Night on the Docks (Sax)", "al-km-jazz", "Kevin_MacLeod_-_Night_on_the_Docks_-_Sax.mp3", "02:54", false, "a-kevin-macleod", KM_JAZZ),
  T("km-i-knew-a-guy", "I Knew a Guy", "al-km-jazz", "Kevin_MacLeod_-_I_Knew_a_Guy.mp3", "02:47", false, "a-kevin-macleod", KM_JAZZ),
  T("km-dances-and-dames", "Dances and Dames", "al-km-jazz", "Kevin_MacLeod_-_Dances_and_Dames.mp3", "02:29", false, "a-kevin-macleod", KM_JAZZ),
  T("km-faster-does-it", "Faster Does It", "al-km-jazz", "Kevin_MacLeod_-_Faster_Does_It.mp3", "03:02", false, "a-kevin-macleod", KM_JAZZ),
  T("km-off-to-osaka", "Off to Osaka", "al-km-jazz", "Kevin_MacLeod_-_Off_to_Osaka.mp3", "01:50", false, "a-kevin-macleod", KM_JAZZ),
  T("km-aces-high", "Aces High", "al-km-funk", "Kevin_MacLeod_-_01_-_Aces_High.mp3", "03:13", false, "a-kevin-macleod", KM_FUNK),
  T("km-presenterator", "Presenterator", "al-km-funk", "Kevin_MacLeod_-_04_-_Presenterator.mp3", "04:16", false, "a-kevin-macleod", KM_FUNK),
  T("km-private-eye", "Private Eye", "al-km-funk", "Kevin_MacLeod_-_02_-_Private_Eye.mp3", "01:16", false, "a-kevin-macleod", KM_FUNK),
  T("km-soporific", "Soporific", "al-km-contemporary", "Kevin_MacLeod_-_Soporific.mp3", "04:53", false, "a-kevin-macleod", KM_CONTEMPORARY),
  T("km-enchanted-journey", "Enchanted Journey", "al-km-contemporary", "Kevin_MacLeod_-_Enchanted_Journey.mp3", "04:30", false, "a-kevin-macleod", KM_CONTEMPORARY),
  T("km-cattails", "Cattails", "al-km-contemporary", "Kevin_MacLeod_-_Cattails.mp3", "02:39", false, "a-kevin-macleod", KM_CONTEMPORARY),
  T("km-devastation-and-revenge", "Devastation and Revenge", "al-km-contemporary", "Kevin_MacLeod_-_Devastation_and_Revenge.mp3", "03:05", true, "a-kevin-macleod", KM_CONTEMPORARY),
  // Komiku · CC0
  T("komiku-everything-is-groovy", "Everything Is Groovy (How to Move Your Body)", "al-komiku-helice", "Komiku - Helice Awesome Dance Adventure !! - 04 Everything is groovy (How to move your body).mp3", "01:56", false, "a-komiku", KOMIKU_HELICE),
  T("komiku-not-a-club", "I'm in the Not-a-Club", "al-komiku-helice", "Komiku - Helice Awesome Dance Adventure !! - 03 I'm in the Not-a-Club.mp3", "01:12", false, "a-komiku", KOMIKU_HELICE),
  T("komiku-road-1-chill", "Road 1 · Chill", "al-komiku-helice", "Komiku - Helice Awesome Dance Adventure !! - 12 Road 1 Chill.mp3", "01:47", false, "a-komiku", KOMIKU_HELICE),
  T("komiku-little-town", "Little Town Before Big City", "al-komiku-helice", "Komiku - Helice Awesome Dance Adventure !! - 18 Little town before Big city.mp3", "02:02", false, "a-komiku", KOMIKU_HELICE),
  T("komiku-road-3-chill", "Road 3 · Chill", "al-komiku-helice", "Komiku - Helice Awesome Dance Adventure !! - 19 Road 3 Chill.mp3", "01:46", false, "a-komiku", KOMIKU_HELICE),
  T("komiku-journey-begins", "The Journey Begins", "al-komiku-helice", "Komiku - Helice Awesome Dance Adventure !! - 11 The journey begins.mp3", "01:41", false, "a-komiku", KOMIKU_HELICE),
  T("komiku-tale-main-theme", "Tale on the Late (Main Theme)", "al-komiku-tale", "Komiku_-_01_-_Tale_on_the_Late_Main_Theme.mp3", "01:16", false, "a-komiku", KOMIKU_TALE),
  T("komiku-road-we-travel", "The Road We Used to Travel", "al-komiku-tale", "Komiku_-_03_-_The_road_we_use_to_travel_when_we_were_kids.mp3", "02:20", false, "a-komiku", KOMIKU_TALE),
  T("komiku-village-2068", "Village, 2068", "al-komiku-tale", "Komiku_-_09_-_Village_2068.mp3", "02:12", false, "a-komiku", KOMIKU_TALE),
  T("komiku-the-wind", "The Wind", "al-komiku-tale", "Komiku_-_13_-_The_Wind.mp3", "01:54", false, "a-komiku", KOMIKU_TALE),
];

export const PLAYLISTS: MusicPlaylist[] = [
  {
    id: "pl-after-hours-jazz",
    slug: "after-hours-jazz",
    name: "After Hours Jazz",
    description: "Sax, vibes and brushed drums for late evenings.",
    trackIds: ["km-night-on-the-docks", "km-backed-vibes", "km-as-i-figure", "km-acid-jazz", "km-i-knew-a-guy", "km-soporific"],
    from: "#221B17",
    to: "#CDB69E",
  },
  {
    id: "pl-groove",
    slug: "groove-session",
    name: "Groove Session",
    description: "Funk, electro and feel-good beats to move to.",
    trackIds: ["km-aces-high", "komiku-everything-is-groovy", "km-presenterator", "komiku-not-a-club", "km-faster-does-it", "km-private-eye"],
    from: "#534133",
    to: "#F2E6D8",
  },
  {
    id: "pl-lofi-roads",
    slug: "lo-fi-roads",
    name: "Lo-fi Roads",
    description: "Soft electronic and chill game tunes for focus.",
    trackIds: ["komiku-road-1-chill", "komiku-road-3-chill", "komiku-little-town", "komiku-the-wind", "komiku-village-2068", "km-cattails"],
    from: "#3c2a21",
    to: "#BAB0A7",
  },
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
  {
    id: "pl-deep-focus",
    slug: "deep-focus",
    name: "Deep Focus",
    description: "Bach on piano: calm, clear lines for work and study.",
    trackIds: ["goldberg-aria", "fugue-contrapunctus-1", "goldberg-var-13", "fugue-canon-octave", "goldberg-var-7", "fugue-contrapunctus-9", "goldberg-aria-da-capo"],
    from: "#3c2a21",
    to: "#CDB69E",
  },
  {
    id: "pl-morning",
    slug: "slow-morning",
    name: "Slow Morning",
    description: "Gentle piano from Chopin and Bach to start the day.",
    trackIds: ["nocturne-op9-2", "goldberg-aria", "nocturne-op55-2", "goldberg-var-13", "nocturne-b49"],
    from: "#6C5D50",
    to: "#E3D3C1",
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
