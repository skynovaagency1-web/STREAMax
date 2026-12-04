import type { Episode, Title } from "./types";

/**
 * Free series: every episode has its own video file on the Internet Archive.
 *
 * - Les Vampires (1915): public domain everywhere. Louis Feuillade, its director and
 *   writer, died in 1925, and the serial was published in 1915.
 * - Caminandes (2013–2016): Blender Studio's llama shorts, released under CC BY 3.0
 *   (free to stream commercially with credit, shown on the title page).
 */

const ia = (id: string, file: string) => `https://archive.org/download/${encodeURIComponent(id)}/${encodeURIComponent(file)}`;
const commons = (file: string, width: number) =>
  `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file.replace(/ /g, "_"))}?width=${width}`;

function ep(
  prefix: string,
  number: number,
  title: string,
  synopsis: string,
  durationMin: number,
  archiveId: string,
  file: string,
): Episode {
  return { id: `${prefix}-e${number}`, number, title, synopsis, durationMin, streamUrl: ia(archiveId, file) };
}

const lesVampires: Title = {
  id: "pd-les-vampires",
  slug: "les-vampires",
  kind: "series",
  name: "Les Vampires",
  tagline: "Paris belongs to them after dark.",
  synopsis:
    "Reporter Philippe Guérande hunts the Vampires, a masked gang of thieves and poisoners led by the unforgettable Irma Vep, through rooftops, cabarets and secret passages of 1915 Paris. The original crime serial, in ten chapters.",
  year: 1915,
  rating: "10",
  genres: ["Thriller", "Drama"],
  director: "Louis Feuillade",
  source: { type: "public-domain", archiveId: "lesVampires1915Episode1-theSeveredHead" },
  minPlan: "free",
  streamUrl: ia("lesVampires1915Episode1-theSeveredHead", "1LesVampires_512kb.mp4"),
  artwork: {
    from: "#7f1d1d",
    to: "#09090b",
    poster: commons("Lesvampiresposter.jpg", 500),
    backdrop: commons("Les Vampires - Irma Vep (Musidora).jpg", 1600),
  },
  seasons: [
    {
      number: 1,
      episodes: [
        ep("lv", 1, "The Severed Head", "A government investigator vanishes, and Philippe follows the trail to a remote château full of secrets.", 31, "lesVampires1915Episode1-theSeveredHead", "1LesVampires_512kb.mp4"),
        ep("lv", 2, "The Ring That Kills", "A ballerina receives a gift from an admirer. It will be her last.", 13, "lesVampires1915Episode2-theRingThatKills", "2LesVampires-laBagueQuiTue_512kb.mp4"),
        ep("lv", 3, "The Red Codebook", "Philippe gets hold of the gang's coded notebook, and the Vampires will kill to have it back.", 39, "lesVampires1915Episode3-theRedCodebook", "3LesVampires-leCryptogrammeRouge_512kb.mp4"),
        ep("lv", 4, "The Spectre", "A new office clerk is not who she seems.", 30, "lesVampires1915Episode4-theSpectre", "4LesVampires-leSpectre_512kb.mp4"),
        ep("lv", 5, "Dead Man's Escape", "The Grand Vampire is caught at last. Getting him to trial is another matter.", 35, "lesVampires1915Episode5-lvasionDuMort", "5LesVampires_512kb.mp4"),
        ep("lv", 6, "Hypnotic Eyes", "A rival criminal with a hypnotic stare abducts Irma Vep.", 54, "lesVampires1915Episode6-hypnoticEyes", "6LesVampires-lesYeuxQuiFascinent_512kb.mp4"),
        ep("lv", 7, "Satanas", "A mysterious new leader takes control of the gang, and his weapons are explosive.", 42, "lesVampires1915Episode7-satanus", "7LesVampires-satanas_512kb.mp4"),
        ep("lv", 8, "The Thunder Master", "Satanas aims a cannon at the heart of Paris.", 50, "lesVampires1915Episode8-theThunderMaster", "8LesVampires-leMatreDeLaFoudre_512kb.mp4"),
        ep("lv", 9, "The Poisoner", "A new chief brings new methods: poison, served at a society ball.", 48, "lesVampires1915Episode9-thePoisoner", "9LesVampires-lhommeDesPoisons_512kb.mp4"),
        ep("lv", 10, "The Terrible Wedding", "The Vampires gather for a wedding, and Philippe prepares the final raid.", 58, "lesVampires1915Episode10-theTerribleWedding", "10LesVampires-lesNocesSanglantes_512kb.mp4"),
      ],
    },
  ],
  featured: true,
  isNew: true,
};

const caminandes: Title = {
  id: "cc-caminandes",
  slug: "caminandes",
  kind: "series",
  name: "Caminandes",
  tagline: "One stubborn llama. Zero obstacles he won't try.",
  synopsis:
    "Koro the llama lives in Patagonia and will do anything to reach the greener grass on the other side: fences, roads and a cheeky penguin included. Three short, wordless comedies from Blender Studio.",
  year: 2013,
  rating: "TP",
  genres: ["Animation", "Comedy"],
  director: "Pablo Vazquez",
  source: { type: "creative-commons", archiveId: "Caminandes1LlamaDrama", license: "CC BY 3.0", credit: "Blender Studio" },
  minPlan: "free",
  streamUrl: ia("Caminandes1LlamaDrama", "01_llama_drama_1080p.mp4"),
  artwork: {
    from: "#ca8a04",
    to: "#1e3a8a",
    poster: commons("Blender Foundation - Caminandes - Episode 3 - Llamigos - Cover thumbnail.png", 500),
    backdrop: commons("Blender Foundation - Caminandes - Episode 2 - Gran Dillama - Cover thumbnail.png", 1600),
  },
  seasons: [
    {
      number: 1,
      episodes: [
        ep("cam", 1, "Llama Drama", "Koro wants to cross a road. The road has other ideas.", 2, "Caminandes1LlamaDrama", "01_llama_drama_1080p.mp4"),
        ep("cam", 2, "Gran Dillama", "The grass is greener on the other side of an electric fence.", 3, "Caminandes2GranDillama", "02_gran_dillama_1080p.mp4"),
        ep("cam", 3, "Llamigos", "Winter is coming and food is scarce, until Koro meets a hungry penguin called Oti.", 3, "CaminandesLlamigos", "Caminandes_ Llamigos-1080p.mp4"),
      ],
    },
  ],
  isNew: true,
};

export const FREE_SERIES: Title[] = [lesVampires, caminandes];
