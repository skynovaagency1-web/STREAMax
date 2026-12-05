import { DEMO_APPLICATIONS, type CreatorApplication, type EarningEntry } from "@davimax/core";

/**
 * Demo numbers for the artist and filmmaker dashboards, until plays, views and earnings
 * are read from Supabase (earnings table) and Cloudflare Stream analytics.
 * Everything is generated from a fixed seed so the page looks the same on every visit.
 */

function seeded(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

/** 30 days ending 4 Dec 2026, with a weekend lift and a release bump. */
function daily(seed: number, base: number, bumpDay: number) {
  const r = seeded(seed);
  return Array.from({ length: 30 }, (_, i) => {
    const d = new Date(Date.UTC(2026, 10, 5 + i));
    const weekend = [0, 6].includes(d.getUTCDay()) ? 1.25 : 1;
    const bump = i >= bumpDay ? 1.6 - (i - bumpDay) * 0.04 : 1;
    return {
      label: d.toLocaleDateString("fr-FR", { day: "numeric", month: "short", timeZone: "UTC" }),
      value: Math.round(base * weekend * bump * (0.85 + r() * 0.3)),
    };
  });
}

function ledger(creatorId: string, items: [EarningEntry["source"], number, number[]][]): EarningEntry[] {
  return items.flatMap(([source, count, amounts]) =>
    Array.from({ length: count }, (_, i) => ({
      creatorId, source, grossCents: amounts[i % amounts.length], at: `2026-12-0${(i % 4) + 1}T12:00:00Z`,
    })),
  );
}

export function demoApplication(id: string): CreatorApplication {
  return DEMO_APPLICATIONS.find((a) => a.id === id)!;
}

export const ARTIST_DEMO = {
  /** Verified demo artist; ?preview=new shows a new applicant instead. */
  verifiedId: "a-chopin",
  newId: "a-nadia",
  creatorId: "c-elise",
  streams: daily(7, 4300, 21),
  listeners: 38_420,
  listenersChange: 12,
  followers: 5_210,
  followersNew: 342,
  saves: 9_870,
  topTracks: [
    { title: "Nocturne in E-flat, Op. 9 No. 2", release: "Nocturnes, Vol. 1", plays: 41_820, saves: 2_910, change: 18 },
    { title: "Gymnopédie No. 1", release: "Single", plays: 33_400, saves: 2_480, change: 64 },
    { title: "Nocturne in C-sharp minor", release: "Nocturnes, Vol. 1", plays: 21_050, saves: 1_320, change: -4 },
    { title: "Prelude in E minor, Op. 28 No. 4", release: "Nocturnes, Vol. 1", plays: 15_730, saves: 940, change: 3 },
    { title: "Gnossienne No. 1", release: "Single", plays: 9_880, saves: 610, change: 22 },
  ],
  cities: [
    { label: "Paris", value: 8_420 }, { label: "Brussels", value: 6_910 }, { label: "Lyon", value: 3_380 },
    { label: "Montréal", value: 2_760 }, { label: "Geneva", value: 1_940 },
  ],
  sources: [
    { label: "Davimax playlists", value: 46 }, { label: "Your profile", value: 21 }, { label: "Search", value: 17 },
    { label: "Listeners' own playlists", value: 11 }, { label: "Shared links", value: 5 },
  ],
  releases: [
    { title: "Gymnopédie No. 1", kind: "Single", date: "2026-11-26", state: "Live" },
    { title: "Nocturnes, Vol. 1", kind: "Album · 9 tracks", date: "2026-11-05", state: "Live" },
    { title: "Gnossiennes (EP)", kind: "EP · 3 tracks", date: "2027-01-16", state: "Scheduled" },
  ],
  supporters: [
    { name: "Camille D.", amount: 2_000, note: "Tipped 4 times" },
    { name: "Hugo M.", amount: 1_000, note: "Bought Nocturnes, Vol. 1" },
    { name: "Sofia R.", amount: 500, note: "First tip" },
  ],
  career: [
    { id: "profile", label: "Profile photo, bio and links", help: "Listeners follow artists they can picture.", done: true },
    { id: "isrc", label: "ISRC code on every track", help: "So every play is counted for your royalties.", done: true },
    { id: "sacem", label: "SACEM / SABAM details", help: "Collect performance royalties on your compositions.", done: true },
    { id: "lyrics", label: "Add credits and liner notes", help: "Who played, where you recorded. Shown on the album page.", done: false },
    { id: "pitch", label: "Pitch your next release to Davimax playlists", help: "Pitch at least 2 weeks before release day.", done: false, href: "#releases" },
    { id: "presave", label: "Share a pre-save link for Gnossiennes", help: "Fans get it in their library on release day.", done: false },
    { id: "socials", label: "Link Instagram and YouTube", help: "We show your latest posts on your artist page.", done: false },
  ],
  ledger: ledger("c-elise", [["subscription-pool", 1, [128_000]], ["tip", 31, [200, 500, 1000]], ["purchase", 22, [799, 129]]]),
};

export const FILMMAKER_DEMO = {
  verifiedId: "f-lina",
  newId: "f-tunde",
  creatorId: "c-lina",
  views: daily(11, 2900, 18),
  minutesWatched: 96_750,
  completion: 71,
  followers: 1_840,
  followersNew: 126,
  titles: [
    { title: "City of Hands", kind: "Documentary", rating: "TP", views: 21_400, minutes: 58_200, completion: 74, earnedCents: 182_300, state: "Live" },
    { title: "Sunday Jollof", kind: "Series", rating: "10", views: 14_900, minutes: 36_100, completion: 66, earnedCents: 109_800, state: "Live" },
    { title: "Harbour Lights", kind: "Short film", rating: "TP", views: 0, minutes: 0, completion: 0, earnedCents: 0, state: "In moderation" },
  ],
  countries: [
    { label: "France", value: 12_800 }, { label: "Nigeria", value: 7_450 }, { label: "Belgium", value: 3_920 },
    { label: "Canada", value: 3_100 }, { label: "Senegal", value: 2_210 },
  ],
  devices: [
    { label: "TV", value: 44 }, { label: "Phone", value: 31 }, { label: "Computer", value: 19 }, { label: "Tablet", value: 6 },
  ],
  career: [
    { id: "keyart", label: "Poster and backdrop for every title", help: "Titles with key art get about 3× more clicks.", done: true },
    { id: "trailer", label: "Trailer for Sunday Jollof", help: "A 60–90 second trailer plays in the hero banner.", done: true },
    { id: "subs", label: "French and English subtitles", help: "Opens your films to the whole Davimax audience.", done: false },
    { id: "ratings", label: "Age rating on every title", help: "Required by French law (CSA / Arcom categories).", done: true },
    { id: "festival", label: "Add festival selections and awards", help: "Shown as laurels on the title page.", done: false },
    { id: "eo", label: "E&O insurance (for bigger deals)", help: "Needed later for distribution and broadcast deals.", done: false },
  ],
  ledger: ledger("c-lina", [["rental", 64, [399]], ["purchase", 18, [999]], ["tip", 12, [200, 500]], ["subscription-pool", 1, [184_000]]]),
};
