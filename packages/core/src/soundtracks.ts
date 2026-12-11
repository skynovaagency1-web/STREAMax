import { TITLES } from "./catalog";
import type { Title } from "./types";

/**
 * "Soundtrack & featured music" for films and series: tracks from the Davimaxx Music catalogue
 * that play alongside a title. Silent films get the classical repertoire cinema pianists and
 * orchestras used; open movies get independent electronic and lo-fi. These are featured picks,
 * not the films' original scores (none of those are in the catalogue yet); a creator's own score
 * linked in the Creator Studio takes this place once uploads are live.
 */
export interface FilmSoundtrack {
  titleSlug: string;
  /** "Featured music" for picks, "Original score" once a creator links one. */
  kind: "featured" | "score";
  note: string;
  trackIds: string[];
}

const SILENT_NOTE = "Pieces cinema pianists and orchestras played under silent films.";
const OPEN_NOTE = "Independent tracks from Davimaxx Music artists, picked for this film.";

const PICKS: Record<string, string[]> = {
  nosferatu: ["nocturne-op27-1", "debussy-cathedrale", "satie-gnossienne-1", "beethoven-pathetique-1"],
  "the-cabinet-of-dr-caligari": ["satie-gnossienne-3", "fugue-three-subjects", "mozart-rondo-k511", "nocturne-op48-1"],
  "the-phantom-of-the-opera": ["fugue-contrapunctus-1", "tchaikovsky-romeo-juliet", "ballade-1"],
  "battleship-potemkin": ["beethoven-5-1", "tchaikovsky-1812", "beethoven-egmont"],
  "20000-leagues-under-the-sea": ["debussy-reflets", "debussy-poissons-or", "debussy-cathedrale"],
  "frankenstein-1910": ["nocturne-op9-1", "satie-gnossienne-2", "fugue-contrapunctus-2"],
  "a-trip-to-the-moon": ["tchaikovsky-nutcracker-1", "debussy-feux-artifice", "grande-valse"],
  "the-great-train-robbery": ["beethoven-5-4", "vivaldi-summer-3", "polonaise-heroic"],
  "faust-1926": ["beethoven-pathetique-1", "fugue-three-subjects", "tchaikovsky-romeo-juliet"],
  "sunrise-1927": ["debussy-clair-de-lune", "satie-gymnopedie-1", "nocturne-op9-2", "debussy-arabesque-1"],
  "nanook-of-the-north": ["vivaldi-winter-1", "vivaldi-winter-2", "debussy-pas-sur-la-neige"],
  "broken-blossoms": ["satie-gymnopedie-3", "nocturne-b49", "debussy-fille-cheveux-lin"],
  "within-our-gates": ["beethoven-pathetique-2", "nocturne-op55-2", "mozart-k333-2"],
  "les-vampires": ["satie-gnossienne-1", "km-private-eye", "nocturne-op27-1", "saint-saens-rondo-capriccioso"],
  "sprite-fright": ["km-devastation-and-revenge", "komiku-not-a-club", "km-dances-and-dames"],
  charge: ["km-aces-high", "km-faster-does-it", "komiku-everything-is-groovy"],
  spring: ["komiku-the-wind", "km-enchanted-journey", "vivaldi-spring-1"],
  "cosmos-laundromat": ["komiku-village-2068", "km-soporific", "debussy-voiles"],
  "agent-327": ["km-private-eye", "km-night-on-the-docks", "km-off-to-osaka"],
  "tears-of-steel": ["komiku-village-2068", "km-devastation-and-revenge", "km-presenterator"],
  sintel: ["komiku-journey-begins", "km-enchanted-journey", "komiku-tale-main-theme"],
  "elephants-dream": ["komiku-village-2068", "km-soporific", "satie-gnossienne-4"],
  "glass-half": ["km-backed-vibes", "km-as-i-figure", "km-acid-jazz"],
  "coffee-run": ["komiku-everything-is-groovy", "km-faster-does-it", "komiku-little-town"],
  "wing-it": ["km-aces-high", "komiku-road-1-chill", "komiku-not-a-club"],
  caminandes: ["komiku-little-town", "komiku-road-3-chill", "komiku-the-wind"],
};

export const FILM_SOUNDTRACKS: FilmSoundtrack[] = Object.entries(PICKS).map(([titleSlug, trackIds]) => {
  const t = TITLES.find((x) => x.slug === titleSlug);
  return { titleSlug, kind: "featured", note: t?.source.type === "public-domain" ? SILENT_NOTE : OPEN_NOTE, trackIds };
});

export const soundtrackFor = (slug: string) => FILM_SOUNDTRACKS.find((s) => s.titleSlug === slug);

/** Titles that have music, in catalogue order. */
export function titlesWithSoundtracks(): { title: Title; soundtrack: FilmSoundtrack }[] {
  return TITLES.flatMap((t) => {
    const s = soundtrackFor(t.slug);
    return s ? [{ title: t, soundtrack: s }] : [];
  });
}
