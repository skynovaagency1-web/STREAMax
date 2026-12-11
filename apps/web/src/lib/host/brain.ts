import { link, moodsIn, popularSongs, searchSongs } from "./catalog";
import type { HostLang, HostLink, HostReply, HostSong } from "./types";

/* Built-in karaoke host. Runs without any API key, in the browser or on the server.
 * It only offers real catalogue songs and real pages: it never claims to play or find
 * something the site cannot do. */

const FR_WORDS = /\b(je|tu|nous|vous|est|une|des|les|chanson|chanter|salut|bonjour|merci|quoi|comment|pourquoi|avec|pour|aide|moi|toi|veux|voudrais|ça|c'est|qu'est|truc|musique|ambiance|un|une|du|le|la|mon|ma|est-ce|quelque|chose|chansons|donne|astuce|défi)\b/i;
const EN_WORDS = /\b(i|you|the|song|sing|hello|hi|hey|thanks|what|how|why|with|for|help|me|want|would|music|please|can|any|some|something|songs|give|get|let|play|my|your|is|are|do|does|tip|mood)\b/i;

/** Guess the language of a message. Falls back to the current one when unsure. */
export function detectLang(text: string, current: HostLang): HostLang {
  const fr = (text.match(new RegExp(FR_WORDS, "gi")) ?? []).length + (/[éèàçùâêîôû]/i.test(text) ? 1 : 0);
  const en = (text.match(new RegExp(EN_WORDS, "gi")) ?? []).length;
  if (fr > en) return "fr";
  if (en > fr) return "en";
  return current;
}

export const WELCOME: Record<HostLang, string> = {
  en: "Hey superstar! Welcome to the ultimate karaoke experience. I'm your host! Pick your favorite song, grab the mic and let your voice shine. What are we singing today?",
  fr: "Salut superstar ! Bienvenue dans l'expérience karaoké ultime. Je suis ton animateur ! Choisis ta chanson préférée, prends le micro et fais briller ta voix. Alors, qu'est-ce qu'on chante aujourd'hui ?",
};

const pick = <T,>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)];

const TIPS: Record<HostLang, string[]> = {
  en: [
    "Pro tip: breathe from your belly, not your shoulders. Low breath, big voice!",
    "Warm up first: hum for thirty seconds, then do lip trills like a happy motorboat. Brrrr!",
    "Keep the mic about a fist away from your mouth. Closer for soft parts, back off when you belt.",
    "Use headphones in the booth, so the backing track doesn't sneak into your vocal.",
    "Smile while you sing. Seriously, it brightens your tone. Try it!",
    "Sip room-temperature water, not ice-cold. Your vocal cords will thank you.",
  ],
  fr: [
    "Astuce de pro : respire avec le ventre, pas avec les épaules. Souffle bas, grosse voix !",
    "Échauffe-toi d'abord : fredonne trente secondes, puis fais vibrer les lèvres comme un petit bateau à moteur. Brrrr !",
    "Garde le micro à un poing de ta bouche. Plus près pour les passages doux, recule quand tu envoies fort.",
    "Mets un casque dans la cabine, pour que la musique ne se glisse pas dans ta voix.",
    "Souris en chantant. Sérieux, ça éclaircit le timbre. Essaie !",
    "Bois de l'eau à température ambiante, pas glacée. Tes cordes vocales te diront merci.",
  ],
};

const CHALLENGES: Record<HostLang, string[]> = {
  en: [
    "Challenge time! Pick a calm piano piece and sing your own lyrics about your morning, in one take. No restarts allowed!",
    "The whisper-to-roar challenge: start the first line in a whisper and end the last line at full power.",
    "Freestyle challenge: grab a lo-fi beat and invent a chorus about your favourite food. Eight bars, go!",
    "Duet challenge: record one take as yourself, then a second take answering yourself in a different voice.",
  ],
  fr: [
    "C'est l'heure du défi ! Prends un morceau de piano calme et chante tes propres paroles sur ta matinée, en une seule prise. Interdit de recommencer !",
    "Le défi du chuchotement au rugissement : commence la première ligne en chuchotant et finis la dernière à fond.",
    "Défi freestyle : prends un beat lo-fi et invente un refrain sur ton plat préféré. Huit mesures, c'est parti !",
    "Défi duo : enregistre une prise avec ta voix, puis une deuxième où tu te réponds avec une autre voix.",
  ],
};

const t = (lang: HostLang, en: string, fr: string) => (lang === "fr" ? fr : en);

const songLine = (songs: HostSong[], lang: HostLang) =>
  songs
    .slice(0, 3)
    .map((s) => `${s.title}${s.artist ? ` (${s.artist})` : ""}`)
    .join(lang === "fr" ? " ; " : "; ");

function answer(text: string, lang: HostLang): Omit<HostReply, "lang" | "source"> {
  const q = text.toLowerCase();
  const links = (...keys: string[]) => keys.map((k) => link(k, lang)).filter(Boolean) as HostLink[];
  const has = (re: RegExp) => re.test(q);

  if (has(/^(hi|hey|hello|yo|salut|bonjour|coucou|bonsoir|wesh)\b/) && q.length < 25)
    return { reply: t(lang, "Hey hey! Great to have you here. Want a song for your mood, a challenge, or a quick singing tip?", "Hey ! Trop content de te voir. Tu veux une chanson selon ton humeur, un défi, ou une petite astuce de chant ?"), songs: [], links: [] };

  if (has(/\b(thank|thanks|merci)\b/))
    return { reply: t(lang, "Anytime, superstar! Now go make that mic jealous.", "Avec plaisir, superstar ! Maintenant va rendre ce micro jaloux."), songs: [], links: [] };

  if (has(/\b(tip|tips|advice|warm ?up|breath|voice|astuce|conseil|échauff|echauff|respir|voix)\b/))
    return { reply: pick(TIPS[lang]), songs: [], links: [] };

  if (has(/\b(challenge|défi|defi|dare|game|jeu)\b/)) {
    const songs = searchSongs(pick(["calm piano", "lo-fi", "funk"]), undefined, 2);
    return { reply: pick(CHALLENGES[lang]) + t(lang, " Here's a backing track to start with.", " Voilà une musique pour commencer."), songs, links: links("booth") };
  }

  if (has(/\b(how|work|use|record|help|comment|marche|fonctionne|utiliser|enregistr|aide)\b/))
    return {
      reply: t(
        lang,
        "Easy! Pick a backing track below, paste your lyrics, and hit record. You get a three-second countdown, then sing. Afterwards you can balance voice and music, add reverb, download the take, or send it to Artist Studio to publish it.",
        "Facile ! Choisis une musique en dessous, colle tes paroles et lance l'enregistrement. Tu as un compte à rebours de trois secondes, puis tu chantes. Ensuite tu peux équilibrer voix et musique, ajouter de la réverb, télécharger ta prise, ou l'envoyer dans Artist Studio pour la publier.",
      ),
      songs: [],
      links: links("booth", "studio"),
    };

  if (has(/\b(premium|price|prix|abonnement|subscription|payer|pay)\b/))
    return { reply: t(lang, "Most songs here are free. Music Premium unlocks the premium tracks, with no ads.", "La plupart des chansons ici sont gratuites. Music Premium débloque les morceaux premium, sans pub."), songs: [], links: links("premium") };

  if (has(/\b(publish|upload|release|studio|publier|sortir|mettre en ligne)\b/))
    return { reply: t(lang, "Record your take, then tap Send to Artist Studio. You confirm your rights, add a cover, and publish. Artists keep 70% of what they earn.", "Enregistre ta prise, puis touche Envoyer à Artist Studio. Tu confirmes tes droits, ajoutes une pochette et publies. Les artistes gardent 70 % de ce qu'ils gagnent."), songs: [], links: links("studio") };

  if (has(/\b(film|movie|series|tv|série|serie)\b/))
    return { reply: t(lang, "Movies and series live on Davimaxx TV. But stay a bit, the stage is warm!", "Les films et séries sont sur Davimaxx TV. Mais reste un peu, la scène est chaude !"), songs: [], links: links("tv") };

  if (has(/\b(library|playlist|bibliothèque|bibliotheque)\b/)) return { reply: t(lang, "Your saved songs and playlists are in your library.", "Tes chansons et playlists sont dans ta bibliothèque."), songs: [], links: links("library") };

  if (has(/\b(popular|top|best|famous|hit|hits|trending|populaire|meilleur|tube|tubes|connu)\b/)) {
    const songs = popularSongs(4);
    return {
      reply: t(
        lang,
        `Our crowd favourites right now: ${songLine(songs, lang)}. Heads up, our catalogue is free and legal music, so no chart covers yet, but these are great to sing over!`,
        `Les chouchous du moment : ${songLine(songs, lang)}. Petite précision : notre catalogue, c'est de la musique libre et légale, donc pas encore de reprises du top 50, mais c'est parfait pour chanter dessus !`,
      ),
      songs,
      links: [],
    };
  }

  const moods = moodsIn(text);
  const found = searchSongs(text, moods[0]);
  if (found.length) {
    const intro = moods.length
      ? t(lang, `Feeling ${moods[0]}? I've got you.`, `Envie de quelque chose de ${({ calm: "calme", romantic: "romantique", sad: "mélancolique", focus: "concentré", chill: "chill", party: "festif", groovy: "groovy", happy: "joyeux", energetic: "énergique", night: "nocturne", elegant: "élégant" } as Record<string, string>)[moods[0]] ?? moods[0]} ? J'ai ce qu'il te faut.`)
      : t(lang, "Found these in our catalogue.", "J'ai trouvé ça dans notre catalogue.");
    return { reply: `${intro} ${songLine(found, lang)}. ${t(lang, "Tap Sing it and the booth is yours!", "Touche Chanter et la cabine est à toi !")}`, songs: found, links: [] };
  }

  if (has(/\b(song|songs|sing|chanson|chansons|chanter|by|de)\b/) || q.split(" ").length <= 4)
    return {
      reply: t(
        lang,
        "I couldn't find that one in our catalogue. We only carry free, legal music for now: piano classics, jazz, funk, lo-fi and electronic beats. Tell me a mood and I'll pick something!",
        "Je ne trouve pas ce titre dans notre catalogue. Pour l'instant on n'a que de la musique libre et légale : classiques au piano, jazz, funk, lo-fi et électro. Donne-moi une humeur et je choisis pour toi !",
      ),
      songs: popularSongs(3),
      links: links("search"),
    };

  return {
    reply: t(
      lang,
      "I'm your karaoke host, so I'm best at songs, challenges and singing tips! Tell me your mood, like chill, party or romantic, and I'll find you a track.",
      "Je suis ton animateur karaoké, donc mon truc c'est les chansons, les défis et les astuces de chant ! Dis-moi ton humeur, genre chill, fête ou romantique, et je te trouve un morceau.",
    ),
    songs: [],
    links: [],
  };
}

export function localReply(text: string, current: HostLang, forceLang = false): HostReply {
  const lang = forceLang ? current : detectLang(text, current);
  return { ...answer(text, lang), lang, source: "local" };
}
