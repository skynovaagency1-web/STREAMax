/**
 * Davimaxx Music catalogue.
 *
 * Independent artists upload music they own. Until the first artists join, the catalogue is
 * openly licensed music (Kevin MacLeod CC BY 4.0, Komiku CC0) plus public-domain classical
 * recordings: Chopin (Musopen, CC0, Internet Archive), Bach (Kimiko Ishizaka, CC0) and, from
 * Wikimedia Commons, Beethoven, Mozart, Tchaikovsky, Vivaldi, Debussy, Satie and Saint-Saëns,
 * plus 1950s Congolese recordings given to the public domain by the Swiss Foundation Public Domain.
 * Commons audio is streamed from its MP3 transcodes on upload.wikimedia.org.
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
const portrait = (file: string, width = 960) =>
  `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=${width}`;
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
  {
    id: "a-beethoven",
    slug: "ludwig-van-beethoven",
    name: "Ludwig van Beethoven",
    gender: "male",
    bio: "Composer and pianist (1770–1827) from Bonn who carried music from Mozart's world into the Romantic age. The “Pathétique” sonata, the Fifth Symphony and the Egmont Overture.",
    genres: ["Classical", "Symphonic", "Piano"],
    image: portrait("Beethoven.jpg"),
    from: "#221B17",
    to: "#9A8875",
    verified: true,
    credit: "Recordings by Musopen · public domain / CC0 (Wikimedia Commons)",
  },
  {
    id: "a-mozart",
    slug: "wolfgang-amadeus-mozart",
    name: "Wolfgang Amadeus Mozart",
    gender: "male",
    bio: "Composer (1756–1791) from Salzburg who wrote more than 600 works. Piano sonatas, the Rondo in A minor, Symphony No. 34 and the Flute Concerto in G.",
    genres: ["Classical", "Piano", "Orchestra"],
    image: portrait("Croce-Mozart-Detail.jpg"),
    from: "#534133",
    to: "#E3D3C1",
    verified: true,
    credit: "Recordings from Musopen and the European Archive · public domain (Wikimedia Commons)",
  },
  {
    id: "a-tchaikovsky",
    slug: "pyotr-ilyich-tchaikovsky",
    name: "Pyotr Ilyich Tchaikovsky",
    gender: "male",
    bio: "Russian composer (1840–1893) of The Nutcracker, Swan Lake and the 1812 Overture. Here with Romeo and Juliet and an early Edison recording of the Nutcracker Suite.",
    genres: ["Romantic", "Orchestra"],
    image: portrait("Tchaikovsky by Reutlinger (cropped).jpg"),
    from: "#3c2a21",
    to: "#BAB0A7",
    verified: true,
    credit: "Recordings by Musopen and the American Symphony Orchestra (Edison) · public domain (Wikimedia Commons)",
  },
  {
    id: "a-vivaldi",
    slug: "antonio-vivaldi",
    name: "Antonio Vivaldi",
    gender: "male",
    bio: "Venetian violinist and composer (1678–1741), the “Red Priest”. The Four Seasons, complete, with John Harrison as soloist.",
    genres: ["Baroque", "Orchestra"],
    image: portrait("Vivaldi.jpg"),
    from: "#534133",
    to: "#CDB69E",
    verified: true,
    credit: "John Harrison, violin · Licensed under Creative Commons: By Attribution-ShareAlike 4.0 (Wikimedia Commons)",
  },
  {
    id: "a-debussy",
    slug: "claude-debussy",
    name: "Claude Debussy",
    gender: "male",
    bio: "French composer (1862–1918) from Saint-Germain-en-Laye who painted with sound. Clair de lune, the Arabesques, and the Préludes played by Marcelle Meyer in Paris.",
    genres: ["Classical", "Piano", "French"],
    image: portrait("Claude Debussy ca 1908, foto av Félix Nadar.jpg"),
    from: "#221B17",
    to: "#CDB69E",
    verified: true,
    credit:
      "Marcelle Meyer (1956–57) and Laurens Goedhart · public domain; Arabesques by Patrizia Prati · CC BY-SA 4.0 (Wikimedia Commons)",
  },
  {
    id: "a-satie",
    slug: "erik-satie",
    name: "Erik Satie",
    gender: "male",
    bio: "Parisian composer and pianist (1866–1925) of Montmartre cabarets. The three Gymnopédies and the Gnossiennes, slow and dreamlike.",
    genres: ["Classical", "Piano", "French"],
    image: portrait("Ericsatie.jpg"),
    from: "#6C5D50",
    to: "#E3D3C1",
    verified: true,
    credit: "Gymnopédies by Michael Laucke; Gnossiennes by Wikimedia Commons performers · public domain",
  },
  {
    id: "a-saint-saens",
    slug: "camille-saint-saens",
    name: "Camille Saint-Saëns",
    gender: "male",
    bio: "Parisian composer, pianist and organist (1835–1921). The Introduction et Rondo capriccioso and the First Cello Concerto.",
    genres: ["Romantic", "Orchestra", "French"],
    image: portrait("Camille Saint-Saëns 2.jpg", 500),
    from: "#3c2a21",
    to: "#C9B6A2",
    verified: true,
    credit: "Recordings by Musopen (Skidmore College Orchestra) · public domain (Wikimedia Commons)",
  },
  {
    id: "a-congo-sessions",
    slug: "congo-sessions-1950s",
    name: "Congo Sessions · 1950s",
    bio: "Highlife and dance music recorded in Léopoldville (today Kinshasa) for the Opika and Ngoma labels between 1948 and 1959: Osei Nyantakyi and his Band, Boele wa Lokele, Dominique Manzadi and more. Each performer is named on the track.",
    genres: ["Afro", "Highlife", "African"],
    from: "#3c2a21",
    to: "#E3B98A",
    verified: true,
    credit: "Opika and Ngoma recordings, 1948–1959 · public domain · Swiss Foundation Public Domain via Wikimedia Commons",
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
  { id: "al-beethoven-pathetique", slug: "pathetique-sonata", title: "Sonata “Pathétique”", artistId: "a-beethoven", year: 1798, from: "#221B17", to: "#9A8875" },
  { id: "al-beethoven-5", slug: "symphony-no-5-and-egmont", title: "Symphony No. 5 & Egmont", artistId: "a-beethoven", year: 1808, from: "#534133", to: "#CDB69E" },
  { id: "al-mozart-sonatas", slug: "mozart-piano-sonatas", title: "Piano Sonatas & Rondo", artistId: "a-mozart", year: 1788, from: "#534133", to: "#F2E6D8" },
  { id: "al-mozart-34", slug: "symphony-no-34-and-flute-concerto", title: "Symphony No. 34 & Flute Concerto", artistId: "a-mozart", year: 1780, from: "#3c2a21", to: "#E3D3C1" },
  { id: "al-tchaikovsky", slug: "nutcracker-and-overtures", title: "Nutcracker & Overtures", artistId: "a-tchaikovsky", year: 1892, from: "#221B17", to: "#BAB0A7" },
  { id: "al-four-seasons", slug: "the-four-seasons", title: "The Four Seasons", artistId: "a-vivaldi", year: 1725, from: "#534133", to: "#CDB69E" },
  { id: "al-debussy-clair", slug: "clair-de-lune-and-images", title: "Clair de lune & Images", artistId: "a-debussy", year: 1905, from: "#221B17", to: "#CDB69E" },
  { id: "al-debussy-preludes", slug: "debussy-preludes", title: "Préludes", artistId: "a-debussy", year: 1913, from: "#3c2a21", to: "#9A8875" },
  { id: "al-satie", slug: "gymnopedies-and-gnossiennes", title: "Gymnopédies & Gnossiennes", artistId: "a-satie", year: 1888, from: "#6C5D50", to: "#E3D3C1" },
  { id: "al-saint-saens", slug: "rondo-capriccioso-and-cello-concerto", title: "Rondo capriccioso & Cello Concerto", artistId: "a-saint-saens", year: 1872, from: "#3c2a21", to: "#C9B6A2" },
  { id: "al-congo-sessions", slug: "leopoldville-sessions", title: "Léopoldville Sessions", artistId: "a-congo-sessions", year: 1955, from: "#3c2a21", to: "#E3B98A" },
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

/** A track streamed from a full audio URL (Wikimedia Commons MP3 transcodes). */
const W = (id: string, title: string, albumId: string, artistId: string, durationSec: number, audioUrl: string, premium = false): Track => ({
  id,
  slug: id,
  title,
  artistId,
  albumId,
  durationSec,
  audioUrl,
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
  // Beethoven · Musopen recordings, public domain / CC0
  W("beethoven-pathetique-1", "Piano Sonata No. 8 “Pathétique” · I. Grave – Allegro di molto e con brio", "al-beethoven-pathetique", "a-beethoven", 420, "https://upload.wikimedia.org/wikipedia/commons/transcoded/2/26/Beethoven%2C_Sonata_No._8_in_C_Minor_Pathetique%2C_Op._13_-_I._Grave_-_Allegro_di_molto_e_con_brio.ogg/Beethoven%2C_Sonata_No._8_in_C_Minor_Pathetique%2C_Op._13_-_I._Grave_-_Allegro_di_molto_e_con_brio.ogg.mp3"),
  W("beethoven-pathetique-2", "Piano Sonata No. 8 “Pathétique” · II. Adagio cantabile", "al-beethoven-pathetique", "a-beethoven", 298, "https://upload.wikimedia.org/wikipedia/commons/transcoded/6/63/Beethoven%2C_Sonata_No._8_in_C_Minor_Pathetique%2C_Op._13_-_II._Adagio_cantabile.ogg/Beethoven%2C_Sonata_No._8_in_C_Minor_Pathetique%2C_Op._13_-_II._Adagio_cantabile.ogg.mp3"),
  W("beethoven-pathetique-3", "Piano Sonata No. 8 “Pathétique” · III. Rondo – Allegro", "al-beethoven-pathetique", "a-beethoven", 275, "https://upload.wikimedia.org/wikipedia/commons/transcoded/8/87/Beethoven%2C_Sonata_No._8_in_C_Minor_Pathetique%2C_Op._13_-_III._Rondo_-_Allegro.ogg/Beethoven%2C_Sonata_No._8_in_C_Minor_Pathetique%2C_Op._13_-_III._Rondo_-_Allegro.ogg.mp3"),
  W("beethoven-cello-sonata-3", "Cello Sonata No. 3 · II. Allegro molto", "al-beethoven-pathetique", "a-beethoven", 210, "https://upload.wikimedia.org/wikipedia/commons/transcoded/d/d0/Ludwig_van_Beethoven_%E2%80%94_Cello_Sonata_No._3_%282nd_movement%29.ogg/Ludwig_van_Beethoven_%E2%80%94_Cello_Sonata_No._3_%282nd_movement%29.ogg.mp3"),
  W("beethoven-5-1", "Symphony No. 5 · I. Allegro con brio", "al-beethoven-5", "a-beethoven", 500, "https://upload.wikimedia.org/wikipedia/commons/transcoded/e/e6/Ludwig_van_Beethoven_-_symphony_no._5_in_c_minor%2C_op._67_-_i._allegro_con_brio.ogg/Ludwig_van_Beethoven_-_symphony_no._5_in_c_minor%2C_op._67_-_i._allegro_con_brio.ogg.mp3"),
  W("beethoven-5-2", "Symphony No. 5 · II. Andante con moto", "al-beethoven-5", "a-beethoven", 599, "https://upload.wikimedia.org/wikipedia/commons/transcoded/c/c0/Ludwig_van_Beethoven_-_symphony_no._5_in_c_minor%2C_op._67_-_ii._andante_con_moto.ogg/Ludwig_van_Beethoven_-_symphony_no._5_in_c_minor%2C_op._67_-_ii._andante_con_moto.ogg.mp3"),
  W("beethoven-5-3", "Symphony No. 5 · III. Allegro", "al-beethoven-5", "a-beethoven", 336, "https://upload.wikimedia.org/wikipedia/commons/transcoded/5/5b/Ludwig_van_Beethoven_-_symphony_no._5_in_c_minor%2C_op._67_-_iii._allegro.ogg/Ludwig_van_Beethoven_-_symphony_no._5_in_c_minor%2C_op._67_-_iii._allegro.ogg.mp3"),
  W("beethoven-5-4", "Symphony No. 5 · IV. Allegro", "al-beethoven-5", "a-beethoven", 707, "https://upload.wikimedia.org/wikipedia/commons/transcoded/4/47/Ludwig_van_Beethoven_-_symphony_no._5_in_c_minor%2C_op._67_-_iv._allegro.ogg/Ludwig_van_Beethoven_-_symphony_no._5_in_c_minor%2C_op._67_-_iv._allegro.ogg.mp3", true),
  W("beethoven-eroica-3", "Symphony No. 3 “Eroica” · III. Scherzo", "al-beethoven-5", "a-beethoven", 349, "https://upload.wikimedia.org/wikipedia/commons/transcoded/0/07/Beethoven_SymphonyNo.3Eroica_LudwigVanBeethoven-SymphonyNo.3InEFlatMajorEroicaOp.55-03-ScherzoAllegroVivace.ogg/Beethoven_SymphonyNo.3Eroica_LudwigVanBeethoven-SymphonyNo.3InEFlatMajorEroicaOp.55-03-ScherzoAllegroVivace.ogg.mp3"),
  W("beethoven-egmont", "Egmont Overture, Op. 84", "al-beethoven-5", "a-beethoven", 541, "https://upload.wikimedia.org/wikipedia/commons/transcoded/2/20/Beethoven_EgmontOvertureOp.84_LudwigVanBeethoven-EgmontOvertureOp.84.ogg/Beethoven_EgmontOvertureOp.84_LudwigVanBeethoven-EgmontOvertureOp.84.ogg.mp3"),
  // Mozart · Musopen and European Archive recordings, public domain
  W("mozart-k545-1", "Piano Sonata No. 16 “Facile” · I. Allegro", "al-mozart-sonatas", "a-mozart", 134, "https://upload.wikimedia.org/wikipedia/commons/transcoded/3/38/Wolfgang_Amadeus_Mozart_-_sonata_no._16_in_c_major%2C_k.545_%27sonata_facile%27_-_i._allegro.ogg/Wolfgang_Amadeus_Mozart_-_sonata_no._16_in_c_major%2C_k.545_%27sonata_facile%27_-_i._allegro.ogg.mp3"),
  W("mozart-k333-1", "Piano Sonata No. 13 · I. Allegro", "al-mozart-sonatas", "a-mozart", 333, "https://upload.wikimedia.org/wikipedia/commons/transcoded/d/d1/Wolfgang_Amadeus_Mozart_-_sonata_no._13_in_b_flat_major%2C_k.333_-_i._allegro.ogg/Wolfgang_Amadeus_Mozart_-_sonata_no._13_in_b_flat_major%2C_k.333_-_i._allegro.ogg.mp3"),
  W("mozart-k333-2", "Piano Sonata No. 13 · II. Andante cantabile", "al-mozart-sonatas", "a-mozart", 376, "https://upload.wikimedia.org/wikipedia/commons/transcoded/7/78/Wolfgang_Amadeus_Mozart_-_sonata_no._13_in_b_flat_major%2C_k.333_-_ii._andante_cantabile.ogg/Wolfgang_Amadeus_Mozart_-_sonata_no._13_in_b_flat_major%2C_k.333_-_ii._andante_cantabile.ogg.mp3"),
  W("mozart-k333-3", "Piano Sonata No. 13 · III. Allegretto grazioso", "al-mozart-sonatas", "a-mozart", 398, "https://upload.wikimedia.org/wikipedia/commons/transcoded/1/14/Wolfgang_Amadeus_Mozart_-_sonata_no._13_in_b_flat_major%2C_k.333_-_iii._allegretto_grazioso.ogg/Wolfgang_Amadeus_Mozart_-_sonata_no._13_in_b_flat_major%2C_k.333_-_iii._allegretto_grazioso.ogg.mp3"),
  W("mozart-rondo-k511", "Rondo in A minor, K. 511", "al-mozart-sonatas", "a-mozart", 625, "https://upload.wikimedia.org/wikipedia/commons/transcoded/b/bb/Wolfgang_Amadeus_Mozart_-_rondo_no._3_in_a_minor%2C_k._511.ogg/Wolfgang_Amadeus_Mozart_-_rondo_no._3_in_a_minor%2C_k._511.ogg.mp3", true),
  W("mozart-34-1", "Symphony No. 34 · I. Allegro vivace", "al-mozart-34", "a-mozart", 440, "https://upload.wikimedia.org/wikipedia/commons/transcoded/b/b2/Mozart_Symphony_No.34_C_major_I._Allegro_vivace_%28Mozart%29_European_Archive.ogg/Mozart_Symphony_No.34_C_major_I._Allegro_vivace_%28Mozart%29_European_Archive.ogg.mp3"),
  W("mozart-34-2", "Symphony No. 34 · II. Andante di molto", "al-mozart-34", "a-mozart", 421, "https://upload.wikimedia.org/wikipedia/commons/transcoded/4/4a/Mozart_Symphony_No.34_C_major_II._Andante_di_molto_%28Mozart%29_European_Archive.ogg/Mozart_Symphony_No.34_C_major_II._Andante_di_molto_%28Mozart%29_European_Archive.ogg.mp3"),
  W("mozart-34-3", "Symphony No. 34 · III. Finale", "al-mozart-34", "a-mozart", 247, "https://upload.wikimedia.org/wikipedia/commons/transcoded/f/f7/Mozart_Symphony_No.34_C_major_III._Finale_%28Allegro_vivace%29_%28Mozart%29_European_Archive.ogg/Mozart_Symphony_No.34_C_major_III._Finale_%28Allegro_vivace%29_%28Mozart%29_European_Archive.ogg.mp3"),
  W("mozart-flute-k313", "Flute Concerto in G, K. 313 · I. Allegro maestoso", "al-mozart-34", "a-mozart", 644, "https://upload.wikimedia.org/wikipedia/commons/transcoded/8/82/Wolfgang_Amadeus_Mozart_-_flute_concerto_in_g_major%2C_k._313_-_i._allegro_maestoso.ogg/Wolfgang_Amadeus_Mozart_-_flute_concerto_in_g_major%2C_k._313_-_i._allegro_maestoso.ogg.mp3"),
  // Tchaikovsky · Musopen and Edison-era recordings, public domain
  W("tchaikovsky-nutcracker-1", "The Nutcracker · Miniature Overture & Chinese Dance", "al-tchaikovsky", "a-tchaikovsky", 257, "https://upload.wikimedia.org/wikipedia/commons/transcoded/e/e1/PDP-CH_-_American_Symphony_Orchestra_-_Casse-Noisette_Suite_-_a_Overture_miniature%2C_b_Danse_Chinoise_-_Pyotr_Ilyich_Tchaikovsky_-_Edison-80594r-6250.flac/PDP-CH_-_American_Symphony_Orchestra_-_Casse-Noisette_Suite_-_a_Overture_miniature%2C_b_Danse_Chinoise_-_Pyotr_Ilyich_Tchaikovsky_-_Edison-80594r-6250.flac.mp3"),
  W("tchaikovsky-nutcracker-2", "The Nutcracker · Sugar Plum Fairy & Reed Flutes", "al-tchaikovsky", "a-tchaikovsky", 232, "https://upload.wikimedia.org/wikipedia/commons/transcoded/c/cd/PDP-CH_-_American_Symphony_Orchestra_-_Casse-Noisette_Suite_-_a_Danse_de_la_F%C3%A9e_Drag%C3%A9e%2C_b_Danse_des_Mirlitons_-_Pyotr_Ilyich_Tchaikovsky_-_Edison-80594l-6252.flac/PDP-CH_-_American_Symphony_Orchestra_-_Casse-Noisette_Suite_-_a_Danse_de_la_F%C3%A9e_Drag%C3%A9e%2C_b_Danse_des_Mirlitons_-_Pyotr_Ilyich_Tchaikovsky_-_Edison-80594l-6252.flac.mp3"),
  W("tchaikovsky-romeo-juliet", "Romeo and Juliet, Overture-Fantasy", "al-tchaikovsky", "a-tchaikovsky", 1112, "https://upload.wikimedia.org/wikipedia/commons/transcoded/a/a9/Pyotr_Ilyich_Tchaikovsky_-_romeo_and_juliet-_overture-fantasy.ogg/Pyotr_Ilyich_Tchaikovsky_-_romeo_and_juliet-_overture-fantasy.ogg.mp3"),
  W("tchaikovsky-1812", "1812 Overture", "al-tchaikovsky", "a-tchaikovsky", 999, "https://upload.wikimedia.org/wikipedia/commons/transcoded/0/04/Pyotr_Ilyich_Tchaikovsky_-_1812_overture.ogg/Pyotr_Ilyich_Tchaikovsky_-_1812_overture.ogg.mp3", true),
  // Vivaldi · John Harrison, violin · CC BY-SA 4.0
  W("vivaldi-spring-1", "Spring · I. Allegro", "al-four-seasons", "a-vivaldi", 215, "https://upload.wikimedia.org/wikipedia/commons/transcoded/f/ff/Vivaldi_-_Four_Seasons_1_Spring_mvt_1_Allegro_-_John_Harrison_violin.oga/Vivaldi_-_Four_Seasons_1_Spring_mvt_1_Allegro_-_John_Harrison_violin.oga.mp3"),
  W("vivaldi-spring-2", "Spring · II. Largo", "al-four-seasons", "a-vivaldi", 172, "https://upload.wikimedia.org/wikipedia/commons/transcoded/9/9f/Vivaldi_-_Four_Seasons_1_Spring_mvt_2_Largo_-_John_Harrison_violin.oga/Vivaldi_-_Four_Seasons_1_Spring_mvt_2_Largo_-_John_Harrison_violin.oga.mp3"),
  W("vivaldi-spring-3", "Spring · III. Allegro", "al-four-seasons", "a-vivaldi", 244, "https://upload.wikimedia.org/wikipedia/commons/transcoded/d/d9/Vivaldi_-_Four_Seasons_1_Spring_mvt_3_Allegro_-_John_Harrison_violin.oga/Vivaldi_-_Four_Seasons_1_Spring_mvt_3_Allegro_-_John_Harrison_violin.oga.mp3"),
  W("vivaldi-summer-1", "Summer · I. Allegro non molto", "al-four-seasons", "a-vivaldi", 302, "https://upload.wikimedia.org/wikipedia/commons/transcoded/a/a5/Vivaldi_-_Four_Seasons_2_Summer_mvt_1_Allegro_non_molto_-_John_Harrison_violin.oga/Vivaldi_-_Four_Seasons_2_Summer_mvt_1_Allegro_non_molto_-_John_Harrison_violin.oga.mp3"),
  W("vivaldi-summer-2", "Summer · II. Adagio", "al-four-seasons", "a-vivaldi", 108, "https://upload.wikimedia.org/wikipedia/commons/transcoded/5/55/Vivaldi_-_Four_Seasons_2_Summer_mvt_2_Adagio_-_John_Harrison_violin.oga/Vivaldi_-_Four_Seasons_2_Summer_mvt_2_Adagio_-_John_Harrison_violin.oga.mp3"),
  W("vivaldi-summer-3", "Summer · III. Presto", "al-four-seasons", "a-vivaldi", 159, "https://upload.wikimedia.org/wikipedia/commons/transcoded/f/fa/Vivaldi_-_Four_Seasons_2_Summer_mvt_3_Presto_-_John_Harrison_violin.oga/Vivaldi_-_Four_Seasons_2_Summer_mvt_3_Presto_-_John_Harrison_violin.oga.mp3"),
  W("vivaldi-autumn-1", "Autumn · I. Allegro", "al-four-seasons", "a-vivaldi", 304, "https://upload.wikimedia.org/wikipedia/commons/transcoded/0/0f/Vivaldi_-_Four_Seasons_3_Autumn_mvt_1_Allegro_-_John_Harrison_violin.oga/Vivaldi_-_Four_Seasons_3_Autumn_mvt_1_Allegro_-_John_Harrison_violin.oga.mp3"),
  W("vivaldi-autumn-2", "Autumn · II. Adagio molto", "al-four-seasons", "a-vivaldi", 153, "https://upload.wikimedia.org/wikipedia/commons/transcoded/8/8b/Vivaldi_-_Four_Seasons_3_Autumn_mvt_2_Adagio_molto_-_John_Harrison_violin.oga/Vivaldi_-_Four_Seasons_3_Autumn_mvt_2_Adagio_molto_-_John_Harrison_violin.oga.mp3"),
  W("vivaldi-autumn-3", "Autumn · III. Allegro", "al-four-seasons", "a-vivaldi", 201, "https://upload.wikimedia.org/wikipedia/commons/transcoded/c/cf/Vivaldi_-_Four_Seasons_3_Autumn_mvt_3_Allegro_-_John_Harrison_violin.oga/Vivaldi_-_Four_Seasons_3_Autumn_mvt_3_Allegro_-_John_Harrison_violin.oga.mp3"),
  W("vivaldi-winter-1", "Winter · I. Allegro non molto", "al-four-seasons", "a-vivaldi", 209, "https://upload.wikimedia.org/wikipedia/commons/transcoded/2/2a/Vivaldi_-_Four_Seasons_4_Winter_mvt_1_Allegro_non_molto_-_John_Harrison_violin.oga/Vivaldi_-_Four_Seasons_4_Winter_mvt_1_Allegro_non_molto_-_John_Harrison_violin.oga.mp3"),
  W("vivaldi-winter-2", "Winter · II. Largo", "al-four-seasons", "a-vivaldi", 132, "https://upload.wikimedia.org/wikipedia/commons/transcoded/b/b1/11_-_Vivaldi_Winter_mvt_2_Largo_-_John_Harrison_violin.ogg/11_-_Vivaldi_Winter_mvt_2_Largo_-_John_Harrison_violin.ogg.mp3"),
  W("vivaldi-winter-3", "Winter · III. Allegro", "al-four-seasons", "a-vivaldi", 193, "https://upload.wikimedia.org/wikipedia/commons/transcoded/2/21/12_-_Vivaldi_Winter_mvt_3_Allegro_-_John_Harrison_violin.ogg/12_-_Vivaldi_Winter_mvt_3_Allegro_-_John_Harrison_violin.ogg.mp3"),
  // Debussy · Marcelle Meyer (1956–57), Laurens Goedhart: public domain; Patrizia Prati: CC BY-SA 4.0
  W("debussy-clair-de-lune", "Clair de lune", "al-debussy-clair", "a-debussy", 304, "https://upload.wikimedia.org/wikipedia/commons/transcoded/b/be/Clair_de_lune_%28Claude_Debussy%29_Suite_bergamasque.ogg/Clair_de_lune_%28Claude_Debussy%29_Suite_bergamasque.ogg.mp3"),
  W("debussy-arabesque-1", "Première Arabesque", "al-debussy-clair", "a-debussy", 293, "https://upload.wikimedia.org/wikipedia/commons/transcoded/0/0f/Claude_Debussy_-_Premi%C3%A8re_Arabesque_-_Patrizia_Prati.ogg/Claude_Debussy_-_Premi%C3%A8re_Arabesque_-_Patrizia_Prati.ogg.mp3"),
  W("debussy-arabesque-2", "Deuxième Arabesque", "al-debussy-clair", "a-debussy", 240, "https://upload.wikimedia.org/wikipedia/commons/transcoded/8/89/Claude_Debussy_-_Deuxi%C3%A8me_Arabesque_-_Patrizia_Prati.ogg/Claude_Debussy_-_Deuxi%C3%A8me_Arabesque_-_Patrizia_Prati.ogg.mp3"),
  W("debussy-reflets", "Images · Reflets dans l'eau", "al-debussy-clair", "a-debussy", 285, "https://upload.wikimedia.org/wikipedia/commons/transcoded/4/47/Claude_Debussy%2C_Images_-_01_Reflets_dans_l%27eau_%28Marcelle_Meyer%2C_1957%29.flac/Claude_Debussy%2C_Images_-_01_Reflets_dans_l%27eau_%28Marcelle_Meyer%2C_1957%29.flac.mp3"),
  W("debussy-poissons-or", "Images · Poissons d'or", "al-debussy-clair", "a-debussy", 220, "https://upload.wikimedia.org/wikipedia/commons/transcoded/8/83/Claude_Debussy%2C_Images_-_06_Poissons_d%27or_%28Marcelle_Meyer%2C_1957%29.flac/Claude_Debussy%2C_Images_-_06_Poissons_d%27or_%28Marcelle_Meyer%2C_1957%29.flac.mp3"),
  W("debussy-danseuses", "Danseuses de Delphes", "al-debussy-preludes", "a-debussy", 144, "https://upload.wikimedia.org/wikipedia/commons/transcoded/2/2e/Claude_Debussy_-_Pr%C3%A9ludes_%28Livre_I%29_-_I._Danseuses_de_Delphes_%28Marcelle_Meyer%2C_1956%29.flac/Claude_Debussy_-_Pr%C3%A9ludes_%28Livre_I%29_-_I._Danseuses_de_Delphes_%28Marcelle_Meyer%2C_1956%29.flac.mp3"),
  W("debussy-voiles", "Voiles", "al-debussy-preludes", "a-debussy", 220, "https://upload.wikimedia.org/wikipedia/commons/transcoded/d/dd/Claude_Debussy_-_Pr%C3%A9ludes_%28Livre_I%29_-_II._Voiles_%28Marcelle_Meyer%2C_1956%29.flac/Claude_Debussy_-_Pr%C3%A9ludes_%28Livre_I%29_-_II._Voiles_%28Marcelle_Meyer%2C_1956%29.flac.mp3"),
  W("debussy-fille-cheveux-lin", "La Fille aux cheveux de lin", "al-debussy-preludes", "a-debussy", 120, "https://upload.wikimedia.org/wikipedia/commons/transcoded/6/62/Claude_Debussy_-_Pr%C3%A9ludes_%28Livre_I%29_-_VIII._La_Fille_aux_cheveux_de_lin_%28Marcelle_Meyer%2C_1956%29.flac/Claude_Debussy_-_Pr%C3%A9ludes_%28Livre_I%29_-_VIII._La_Fille_aux_cheveux_de_lin_%28Marcelle_Meyer%2C_1956%29.flac.mp3"),
  W("debussy-pas-sur-la-neige", "Des pas sur la neige", "al-debussy-preludes", "a-debussy", 275, "https://upload.wikimedia.org/wikipedia/commons/transcoded/3/39/Claude_Debussy_-_Pr%C3%A9ludes_%28Livre_I%29_-_VI._Des_pas_sur_la_neige_%28Marcelle_Meyer%2C_1956%29.flac/Claude_Debussy_-_Pr%C3%A9ludes_%28Livre_I%29_-_VI._Des_pas_sur_la_neige_%28Marcelle_Meyer%2C_1956%29.flac.mp3"),
  W("debussy-cathedrale", "La Cathédrale engloutie", "al-debussy-preludes", "a-debussy", 340, "https://upload.wikimedia.org/wikipedia/commons/transcoded/9/9f/Claude_Debussy_-_Pr%C3%A9ludes_%28Livre_I%29_-_X._La_Cath%C3%A9drale_engloutie_%28Marcelle_Meyer%2C_1956%29.flac/Claude_Debussy_-_Pr%C3%A9ludes_%28Livre_I%29_-_X._La_Cath%C3%A9drale_engloutie_%28Marcelle_Meyer%2C_1956%29.flac.mp3"),
  W("debussy-minstrels", "Minstrels", "al-debussy-preludes", "a-debussy", 125, "https://upload.wikimedia.org/wikipedia/commons/transcoded/f/fd/Claude_Debussy_-_Pr%C3%A9ludes_%28Livre_I%29_-_XII._Minstrels_%28Marcelle_Meyer%2C_1956%29.flac/Claude_Debussy_-_Pr%C3%A9ludes_%28Livre_I%29_-_XII._Minstrels_%28Marcelle_Meyer%2C_1956%29.flac.mp3"),
  W("debussy-bruyeres", "Bruyères", "al-debussy-preludes", "a-debussy", 148, "https://upload.wikimedia.org/wikipedia/commons/transcoded/b/b9/Claude_Debussy_-_Pr%C3%A9ludes_%28Livre_II%29_-_V._Bruy%C3%A8res_%28Marcelle_Meyer%2C_1956%29.flac/Claude_Debussy_-_Pr%C3%A9ludes_%28Livre_II%29_-_V._Bruy%C3%A8res_%28Marcelle_Meyer%2C_1956%29.flac.mp3"),
  W("debussy-feux-artifice", "Feux d'artifice", "al-debussy-preludes", "a-debussy", 239, "https://upload.wikimedia.org/wikipedia/commons/transcoded/7/79/Claude_Debussy_-_Pr%C3%A9ludes_%28Livre_II%29_-_XII._Feux_d%27artifices_%28Marcelle_Meyer%2C_1956%29.flac/Claude_Debussy_-_Pr%C3%A9ludes_%28Livre_II%29_-_XII._Feux_d%27artifices_%28Marcelle_Meyer%2C_1956%29.flac.mp3", true),
  // Satie · Michael Laucke and Commons performers, public domain
  W("satie-gymnopedie-1", "Gymnopédie No. 1", "al-satie", "a-satie", 172, "https://upload.wikimedia.org/wikipedia/commons/transcoded/a/a6/Satie_Gymnopedie_No_1_performed_by_Michael_Laucke.flac/Satie_Gymnopedie_No_1_performed_by_Michael_Laucke.flac.mp3"),
  W("satie-gymnopedie-2", "Gymnopédie No. 2", "al-satie", "a-satie", 147, "https://upload.wikimedia.org/wikipedia/commons/transcoded/3/3d/Satie_Gymnopedie_No_2_performed_by_Michael_Laucke.flac/Satie_Gymnopedie_No_2_performed_by_Michael_Laucke.flac.mp3"),
  W("satie-gymnopedie-3", "Gymnopédie No. 3", "al-satie", "a-satie", 123, "https://upload.wikimedia.org/wikipedia/commons/transcoded/d/db/Satie_Gymnopedie_No_3_performed_by_Michael_Laucke.flac/Satie_Gymnopedie_No_3_performed_by_Michael_Laucke.flac.mp3"),
  W("satie-gnossienne-1", "Gnossienne No. 1", "al-satie", "a-satie", 218, "https://upload.wikimedia.org/wikipedia/commons/transcoded/9/91/Satie_-_Gnossienne_1.ogg/Satie_-_Gnossienne_1.ogg.mp3"),
  W("satie-gnossienne-2", "Gnossienne No. 2", "al-satie", "a-satie", 102, "https://upload.wikimedia.org/wikipedia/commons/transcoded/c/c8/Gnossienne_2_%28Satie%29.ogg/Gnossienne_2_%28Satie%29.ogg.mp3"),
  W("satie-gnossienne-3", "Gnossienne No. 3", "al-satie", "a-satie", 163, "https://upload.wikimedia.org/wikipedia/commons/transcoded/1/10/Gnossienne_3_%28Satie%29.ogg/Gnossienne_3_%28Satie%29.ogg.mp3"),
  W("satie-gnossienne-4", "Gnossienne No. 4", "al-satie", "a-satie", 139, "https://upload.wikimedia.org/wikipedia/commons/transcoded/e/e9/Gnossienne_4_%28Satie%29.ogg/Gnossienne_4_%28Satie%29.ogg.mp3"),
  W("satie-gnossienne-5", "Gnossienne No. 5", "al-satie", "a-satie", 172, "https://upload.wikimedia.org/wikipedia/commons/transcoded/0/07/Gnossienne_5_%28Satie%29.ogg/Gnossienne_5_%28Satie%29.ogg.mp3"),
  // Saint-Saëns · Musopen recordings, public domain
  W("saint-saens-rondo-capriccioso", "Introduction et Rondo capriccioso, Op. 28", "al-saint-saens", "a-saint-saens", 561, "https://upload.wikimedia.org/wikipedia/commons/transcoded/f/ff/Camille_Saint-Saens_-_introduction_et_rondo_capriccioso%2C_op._28.ogg/Camille_Saint-Saens_-_introduction_et_rondo_capriccioso%2C_op._28.ogg.mp3"),
  W("saint-saens-cello-1", "Cello Concerto No. 1 · I. Allegro non troppo", "al-saint-saens", "a-saint-saens", 376, "https://upload.wikimedia.org/wikipedia/commons/transcoded/d/d1/Camille_Saint-Saens_-_cello_concerto_no._1_in_a_minor%2C_op._33_-_i._allegro_non_troppo.ogg/Camille_Saint-Saens_-_cello_concerto_no._1_in_a_minor%2C_op._33_-_i._allegro_non_troppo.ogg.mp3"),
  W("saint-saens-cello-2", "Cello Concerto No. 1 · II. Allegretto con moto", "al-saint-saens", "a-saint-saens", 324, "https://upload.wikimedia.org/wikipedia/commons/transcoded/9/97/Camille_Saint-Saens_-_cello_concerto_no._1_in_a_minor%2C_op._33_-_ii._allegretto_con_mot.ogg/Camille_Saint-Saens_-_cello_concerto_no._1_in_a_minor%2C_op._33_-_ii._allegretto_con_mot.ogg.mp3"),
  W("saint-saens-cello-3", "Cello Concerto No. 1 · III. Tempo primo", "al-saint-saens", "a-saint-saens", 256, "https://upload.wikimedia.org/wikipedia/commons/transcoded/2/2e/Camille_Saint-Saens_-_cello_concerto_no._1_in_a_minor%2C_op._33_-_iii._%28tempo_primo%29.ogg/Camille_Saint-Saens_-_cello_concerto_no._1_in_a_minor%2C_op._33_-_iii._%28tempo_primo%29.ogg.mp3"),
  // Congo Sessions · 1950s Léopoldville recordings (Opika, Ngoma), Swiss Foundation Public Domain
  W("afro-nowaa", "Nowaa · Osei Nyantakyi and his Band", "al-congo-sessions", "a-congo-sessions", 167, "https://upload.wikimedia.org/wikipedia/commons/transcoded/7/77/PDP-CH_-_Osei_Nyantakyi_and_his_Band_-_Nowaa_-_Ashima_high_life_-_Opika-2007-part-27154-21.flac/PDP-CH_-_Osei_Nyantakyi_and_his_Band_-_Nowaa_-_Ashima_high_life_-_Opika-2007-part-27154-21.flac.mp3"),
  W("afro-mini-siki-daho", "Mini Siki Daho · Osei Nyantakyi and his Band", "al-congo-sessions", "a-congo-sessions", 165, "https://upload.wikimedia.org/wikipedia/commons/transcoded/9/95/PDP-CH_-_Osei_Nyantakyi_and_his_Band_-_Mini_Siki_Daho_-_Ashima_High_Life_-_Opika-2007-part-27153-21.flac/PDP-CH_-_Osei_Nyantakyi_and_his_Band_-_Mini_Siki_Daho_-_Ashima_High_Life_-_Opika-2007-part-27153-21.flac.mp3"),
  W("afro-bolimoa-nyango", "Bolimoa Nyango · Boele wa Lokele", "al-congo-sessions", "a-congo-sessions", 189, "https://upload.wikimedia.org/wikipedia/commons/transcoded/3/3b/PDP-CH_-_Boele_wa_Lokele_-_Bolimoa_Nyango_Assoolimbami_-_African_music_in_Kele_language_-_Ngoma-160-cj323.flac/PDP-CH_-_Boele_wa_Lokele_-_Bolimoa_Nyango_Assoolimbami_-_African_music_in_Kele_language_-_Ngoma-160-cj323.flac.mp3"),
  W("afro-ekongo-yoli", "Ekongo Yoli · Boele wa Lokele", "al-congo-sessions", "a-congo-sessions", 194, "https://upload.wikimedia.org/wikipedia/commons/transcoded/3/39/PDP-CH_-_Boele_wa_Lokele_-_Ekongo_Yoli_Atileke_Lyande_-_African_music_in_Kele_language_-_Ngoma-160-cj324.flac/PDP-CH_-_Boele_wa_Lokele_-_Ekongo_Yoli_Atileke_Lyande_-_African_music_in_Kele_language_-_Ngoma-160-cj324.flac.mp3"),
  W("afro-bajolokobanda", "Bajolokobanda · Dominique Manzadi", "al-congo-sessions", "a-congo-sessions", 170, "https://upload.wikimedia.org/wikipedia/commons/transcoded/4/4d/PDP-CH_-_Dominique_Manzadi_-_Bajolokobanda_-_African_music_in_Zande_language_-_Ngoma-1493-j2989.flac/PDP-CH_-_Dominique_Manzadi_-_Bajolokobanda_-_African_music_in_Zande_language_-_Ngoma-1493-j2989.flac.mp3"),
  W("afro-muatubaba", "Muatubaba Kungbekinga · Dominique Manzadi", "al-congo-sessions", "a-congo-sessions", 171, "https://upload.wikimedia.org/wikipedia/commons/transcoded/d/dd/PDP-CH_-_Dominique_Manzadi_-_Muatubaba_Kungbekinga_-_African_music_in_Azande_language_-_Ngoma-1493-j2990.flac/PDP-CH_-_Dominique_Manzadi_-_Muatubaba_Kungbekinga_-_African_music_in_Azande_language_-_Ngoma-1493-j2990.flac.mp3"),
  W("afro-mia-bikini", "Mia Bikini Ngua · J. Kulasala na Angume ko", "al-congo-sessions", "a-congo-sessions", 187, "https://upload.wikimedia.org/wikipedia/commons/transcoded/1/19/PDP-CH_-_J._Kulasala_na_Angume_ko_-_Mia_Bikini_Ngua_Ka_Ksala_-_African_music_in_Kizande_language_-_Ngoma-873-cj1750.flac/PDP-CH_-_J._Kulasala_na_Angume_ko_-_Mia_Bikini_Ngua_Ka_Ksala_-_African_music_in_Kizande_language_-_Ngoma-873-cj1750.flac.mp3"),
  W("afro-ngilima-vele", "Ngilima Vele Kina Sendeo · J. Kulasala na Angume ko", "al-congo-sessions", "a-congo-sessions", 178, "https://upload.wikimedia.org/wikipedia/commons/transcoded/7/74/PDP-CH_-_J._Kulasala_na_Angume_ko_-_Ngilima_Vele_Kina_Sendeo_-_African_music_in_Kizande_language_-_Ngoma-873-cj1749.flac/PDP-CH_-_J._Kulasala_na_Angume_ko_-_Ngilima_Vele_Kina_Sendeo_-_African_music_in_Kizande_language_-_Ngoma-873-cj1749.flac.mp3"),
  W("afro-assayabwe", "Assayabwe · Dialobrou & Diezou Akissi", "al-congo-sessions", "a-congo-sessions", 177, "https://upload.wikimedia.org/wikipedia/commons/transcoded/9/99/PDP-CH_-_Dialobrou_et_Diezou_Akissi_-_Assayabwe_-_Baoule_-_Opika-1298-part-16758-21.flac/PDP-CH_-_Dialobrou_et_Diezou_Akissi_-_Assayabwe_-_Baoule_-_Opika-1298-part-16758-21.flac.mp3"),
  W("afro-djuki", "Djuki · Dialobrou & Diezou Akissi", "al-congo-sessions", "a-congo-sessions", 178, "https://upload.wikimedia.org/wikipedia/commons/transcoded/e/e0/PDP-CH_-_Dialobrou_et_Diezou_Akissi_-_Djuki_-_Baoule_-_Opika-1298-part-16757-21.flac/PDP-CH_-_Dialobrou_et_Diezou_Akissi_-_Djuki_-_Baoule_-_Opika-1298-part-16757-21.flac.mp3"),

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
  {
    id: "pl-afro-roots",
    slug: "afro-roots",
    name: "Afro Roots",
    description: "Highlife and Congolese dance music from 1950s Léopoldville, where modern African pop began.",
    trackIds: ["afro-nowaa", "afro-bolimoa-nyango", "afro-mini-siki-daho", "afro-bajolokobanda", "afro-mia-bikini", "afro-assayabwe", "afro-ekongo-yoli", "afro-ngilima-vele", "afro-muatubaba", "afro-djuki"],
    from: "#3c2a21",
    to: "#E3B98A",
  },
  {
    id: "pl-cinema-scores",
    slug: "cinema-scores",
    name: "Cinema Scores",
    description: "The music of the silent era: pieces cinema pianists and orchestras played under the films, and Saint-Saëns, who wrote the first film score in 1908.",
    trackIds: ["beethoven-egmont", "tchaikovsky-romeo-juliet", "nocturne-op27-1", "saint-saens-rondo-capriccioso", "satie-gnossienne-1", "beethoven-pathetique-1", "debussy-cathedrale", "mozart-rondo-k511", "ballade-1", "beethoven-5-1", "fugue-three-subjects", "tchaikovsky-1812"],
    from: "#1a1511",
    to: "#9A8875",
  },
  {
    id: "pl-paris",
    slug: "made-in-france",
    name: "Made in France",
    description: "Debussy, Satie, Saint-Saëns, Chopin's Paris and Komiku's French chiptune.",
    trackIds: ["debussy-clair-de-lune", "satie-gymnopedie-1", "saint-saens-rondo-capriccioso", "komiku-little-town", "debussy-arabesque-1", "satie-gnossienne-1", "grande-valse", "debussy-fille-cheveux-lin", "komiku-the-wind", "satie-gymnopedie-3"],
    from: "#221B17",
    to: "#CDB69E",
  },
  {
    id: "pl-four-seasons",
    slug: "four-seasons",
    name: "Four Seasons",
    description: "Vivaldi's year in twelve movements, spring to winter.",
    trackIds: ["vivaldi-spring-1", "vivaldi-spring-2", "vivaldi-spring-3", "vivaldi-summer-1", "vivaldi-summer-2", "vivaldi-summer-3", "vivaldi-autumn-1", "vivaldi-autumn-2", "vivaldi-autumn-3", "vivaldi-winter-1", "vivaldi-winter-2", "vivaldi-winter-3"],
    from: "#534133",
    to: "#CDB69E",
  },
  {
    id: "pl-symphonic",
    slug: "symphonic-highlights",
    name: "Symphonic Highlights",
    description: "Big orchestral moments: Beethoven's Fifth, Tchaikovsky, Mozart and Egmont.",
    trackIds: ["beethoven-5-1", "tchaikovsky-romeo-juliet", "mozart-34-1", "beethoven-egmont", "tchaikovsky-nutcracker-2", "beethoven-eroica-3", "mozart-flute-k313"],
    from: "#3c2a21",
    to: "#9A8875",
  },
  {
    id: "pl-dreamy-piano",
    slug: "dreamy-piano",
    name: "Dreamy Piano",
    description: "Satie, Debussy and Mozart for quiet evenings.",
    trackIds: ["satie-gymnopedie-1", "debussy-clair-de-lune", "mozart-k333-2", "satie-gnossienne-3", "debussy-pas-sur-la-neige", "beethoven-pathetique-2", "satie-gymnopedie-2", "debussy-voiles"],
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
