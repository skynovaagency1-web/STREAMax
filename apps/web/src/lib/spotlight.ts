import { ARTISTS } from "@davimax/core";

/** An artist shown in the "Turn the ring" showcases on the Music home page. */
export interface SpotlightArtist {
  id: string;
  name: string;
  years: string;
  genre: string;
  image: string;
  /** Artist page when the catalogue is on Davimax; otherwise the artist is "coming soon". */
  slug?: string;
}

const wm = (file: string) => `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=900`;

const chopin = ARTISTS[0];
const bach = ARTISTS[1];

/** Public-domain portraits (Wikimedia Commons). Only artists with a slug have music on Davimax today. */
export const TRENDING: SpotlightArtist[] = [
  { id: chopin.id, name: chopin.name, years: "1810–1849", genre: "Piano", image: chopin.image!, slug: chopin.slug },
  { id: bach.id, name: bach.name, years: "1685–1750", genre: "Baroque", image: bach.image!, slug: bach.slug },
  { id: "soon-beethoven", name: "Ludwig van Beethoven", years: "1770–1827", genre: "Symphonic", image: wm("Beethoven.jpg") },
  { id: "soon-mozart", name: "Wolfgang Amadeus Mozart", years: "1756–1791", genre: "Classical", image: wm("Croce-Mozart-Detail.jpg") },
  { id: "soon-tchaikovsky", name: "Pyotr Ilyich Tchaikovsky", years: "1840–1893", genre: "Romantic", image: wm("Tchaikovsky by Reutlinger (cropped).jpg") },
];

export const UPCOMING: SpotlightArtist[] = [
  { id: "soon-vivaldi", name: "Antonio Vivaldi", years: "1678–1741", genre: "Baroque", image: wm("Vivaldi.jpg") },
  { id: "soon-debussy", name: "Claude Debussy", years: "1862–1918", genre: "Impressionist", image: wm("Claude Debussy ca 1908, foto av Félix Nadar.jpg") },
  { id: "soon-satie", name: "Erik Satie", years: "1866–1925", genre: "Piano", image: wm("Ericsatie.jpg") },
  { id: "soon-clara-schumann", name: "Clara Schumann", years: "1819–1896", genre: "Romantic piano", image: wm("Franz von Lenbach - Clara Schumann (Pastell 1878).jpg") },
  { id: "soon-lili-boulanger", name: "Lili Boulanger", years: "1893–1918", genre: "Choral", image: wm("Lili Boulanger 1913.jpg") },
];
