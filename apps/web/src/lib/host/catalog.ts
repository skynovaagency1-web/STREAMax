import { ALBUMS, ARTISTS, TRACKS } from "@davimax/core";
import type { HostLang, HostLink, HostSong } from "./types";

/** Moods per genre, used to match "something chill", "un truc qui bouge", etc. */
const GENRE_MOODS: Record<string, string[]> = {
  classical: ["calm", "romantic", "sad", "focus", "elegant"],
  piano: ["calm", "romantic", "sad", "focus"],
  baroque: ["focus", "elegant", "calm"],
  jazz: ["chill", "romantic", "groovy", "night"],
  funk: ["party", "groovy", "happy", "energetic"],
  lounge: ["chill", "night", "romantic"],
  electronic: ["energetic", "party", "happy"],
  chiptune: ["happy", "energetic", "fun"],
  "lo-fi": ["chill", "focus", "night"],
};

export const HOST_SONGS: HostSong[] = TRACKS.map((t) => {
  const artist = ARTISTS.find((a) => a.id === t.artistId);
  const album = ALBUMS.find((a) => a.id === t.albumId);
  const genres = artist?.genres ?? [];
  const moods = [...new Set(genres.flatMap((g) => GENRE_MOODS[g.toLowerCase()] ?? []))];
  return {
    id: t.id,
    title: t.title,
    artist: artist?.name ?? "",
    genres: [...genres, ...(album ? [album.title] : [])],
    moods,
    durationSec: t.durationSec,
    premium: Boolean(t.premium),
  };
});

/** English and French words that point to a mood. */
export const MOOD_WORDS: Record<string, string[]> = {
  calm: ["calm", "relax", "relaxing", "soft", "gentle", "calme", "doux", "douce", "tranquille", "zen", "posé"],
  romantic: ["romantic", "love", "romance", "romantique", "amour", "amoureux", "tendre"],
  sad: ["sad", "melancholy", "blue", "triste", "mélancolique", "nostalgique"],
  focus: ["focus", "study", "work", "concentration", "travail", "réviser", "étudier"],
  chill: ["chill", "cool", "laid back", "lofi", "lo-fi", "posé", "tranquillou"],
  party: ["party", "dance", "dancing", "fête", "soirée", "danser", "ambiance", "bouge"],
  groovy: ["groove", "groovy", "funky", "funk"],
  happy: ["happy", "joyful", "fun", "joyeux", "joyeuse", "gai", "heureux", "fun"],
  energetic: ["energy", "energetic", "hype", "pump", "énergie", "énergique", "pêche", "patate", "motivé"],
  night: ["night", "late", "nuit", "soir", "tard"],
  elegant: ["elegant", "classy", "élégant", "classe", "chic"],
};

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

export function moodsIn(text: string): string[] {
  const t = ` ${norm(text)} `;
  return Object.entries(MOOD_WORDS)
    .filter(([, words]) => words.some((w) => t.includes(` ${norm(w)}`)))
    .map(([m]) => m);
}

/** Search the real catalogue by title, artist, genre or mood. */
export function searchSongs(query: string, mood?: string, limit = 4): HostSong[] {
  const words = norm(query)
    .split(/[^a-z0-9-]+/)
    .filter((w) => w.length > 2);
  const moods = [...(mood ? [mood] : []), ...moodsIn(query)];
  const scored = HOST_SONGS.map((s) => {
    const hay = norm(`${s.title} ${s.artist} ${s.genres.join(" ")}`);
    let score = 0;
    for (const w of words) if (hay.includes(w)) score += w.length > 4 ? 3 : 2;
    for (const m of moods) if (s.moods.includes(m)) score += 2;
    if (!s.premium) score += 0.5;
    return { s, score };
  });
  return scored
    .filter((x) => x.score > 0.5)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.s);
}

/** A varied "popular" pick: one song per artist, free first. */
export function popularSongs(limit = 4): HostSong[] {
  const seen = new Set<string>();
  const out: HostSong[] = [];
  for (const s of [...HOST_SONGS].sort((a, b) => Number(a.premium) - Number(b.premium))) {
    if (seen.has(s.artist)) continue;
    seen.add(s.artist);
    out.push(s);
    if (out.length === limit) break;
  }
  return out;
}

export const songById = (id: string) => HOST_SONGS.find((s) => s.id === id);

/** Pages the host may send people to. Labels per language. */
export const SITE_LINKS: Record<string, { href: string; en: string; fr: string }> = {
  booth: { href: "/music/karaoke#booth", en: "Open the booth", fr: "Ouvrir la cabine" },
  home: { href: "/music", en: "Music home", fr: "Accueil musique" },
  search: { href: "/music/search", en: "Search music", fr: "Chercher de la musique" },
  library: { href: "/music/library", en: "Your library", fr: "Ta bibliothèque" },
  me: { href: "/music/me", en: "My music", fr: "Ma musique" },
  premium: { href: "/music/premium", en: "Music Premium", fr: "Music Premium" },
  studio: { href: "/music/studio#upload", en: "Artist Studio", fr: "Artist Studio" },
  tv: { href: "/", en: "Davimaxx TV", fr: "Davimaxx TV" },
};

export const link = (key: keyof typeof SITE_LINKS | string, lang: HostLang): HostLink | null => {
  const l = SITE_LINKS[key];
  return l ? { href: l.href, label: l[lang] } : null;
};
