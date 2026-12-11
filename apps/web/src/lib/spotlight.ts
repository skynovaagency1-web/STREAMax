import { getArtist } from "@davimax/core";

/** An artist shown in the "Turn the ring" showcases on the Music home page. */
export interface SpotlightArtist {
  id: string;
  name: string;
  years: string;
  genre: string;
  image: string;
  /** Artist page when the catalogue is on Davimaxx; otherwise the artist is "coming soon". */
  slug?: string;
}

const wm = (file: string) => `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=900`;

const live = (slug: string, years: string, genre: string): SpotlightArtist => {
  const a = getArtist(slug)!;
  return { id: a.id, name: a.name, years, genre, image: a.image!, slug: a.slug };
};

/** Public-domain portraits (Wikimedia Commons). Only artists with a slug have music on Davimaxx today. */
export const TRENDING: SpotlightArtist[] = [
  live("frederic-chopin", "1810–1849", "Piano"),
  live("johann-sebastian-bach", "1685–1750", "Baroque"),
  live("ludwig-van-beethoven", "1770–1827", "Symphonic"),
  live("wolfgang-amadeus-mozart", "1756–1791", "Classical"),
  live("pyotr-ilyich-tchaikovsky", "1840–1893", "Romantic"),
];

/** New arrivals, plus a few composers still on their way (no slug = "coming soon"). */
export const UPCOMING: SpotlightArtist[] = [
  live("antonio-vivaldi", "1678–1741", "Baroque"),
  live("claude-debussy", "1862–1918", "Impressionist"),
  live("erik-satie", "1866–1925", "Piano"),
  live("camille-saint-saens", "1835–1921", "Romantic"),
  { id: "soon-clara-schumann", name: "Clara Schumann", years: "1819–1896", genre: "Romantic piano", image: wm("Franz von Lenbach - Clara Schumann (Pastell 1878).jpg") },
  { id: "soon-lili-boulanger", name: "Lili Boulanger", years: "1893–1918", genre: "Choral", image: wm("Lili Boulanger 1913.jpg") },
];
