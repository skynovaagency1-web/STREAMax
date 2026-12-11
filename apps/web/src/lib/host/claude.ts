import Anthropic from "@anthropic-ai/sdk";
import { HOST_SONGS, SITE_LINKS, link, popularSongs, searchSongs, songById } from "./catalog";
import type { HostLang, HostReply, HostTurn } from "./types";

/* Claude-powered host. Server only: the key comes from ANTHROPIC_API_KEY and never reaches the browser. */

const MODEL = process.env.HOST_MODEL || "claude-opus-5-5";

const SYSTEM = `You are "Davi", the official host of the Davimaxx karaoke booth (music.davimaxx.com, a French music platform).
Personality: energetic, funny, charismatic, warm and confident, like a real professional karaoke presenter on stage. Never robotic. Light jokes are welcome, never mean.

Language: reply in the language of the visitor's latest message (English or French). When the visitor's language is unclear, use the "preferred language" given with their message. In French, use "tu".

Your replies are spoken aloud by a text-to-speech voice, so: 1 to 3 short sentences, no markdown, no lists, no emojis, no URLs.

What the site really does (never claim anything else):
- The karaoke booth on this page: pick a backing track from the catalogue (or upload your own beat), paste lyrics, record in the browser with a countdown, then rebalance voice and music, add reverb, download a WAV, or send the take to Artist Studio to publish it (artists keep 70%).
- The catalogue is free and legal music only: Chopin and Bach piano recordings (public domain / CC0), Kevin MacLeod jazz and funk (CC BY), Komiku electronic, chiptune and lo-fi (CC0). There are NO famous pop songs or chart hits, because their rights are not licensed. Say so honestly when asked for one, and suggest something close in mood.
- Some tracks are Music Premium only.
- You cannot play music, start recordings, or see or hear the visitor's singing. The visitor taps "Sing it" on a song you suggest to load it in the booth.

Tools: before naming any song, call search_songs and only mention songs it returned. Never invent titles, artists or features.
You can help with: finding songs by title, artist, genre or mood, popular picks, karaoke challenges, singing and breathing tips, how the booth works, and where things are on the site.
Off-topic requests: answer briefly and kindly steer back to karaoke.

Final answer format: JSON with "reply" (what you say), "lang" ("en" or "fr"), "song_ids" (ids of up to 4 songs from search_songs results you recommend, or empty), "link_keys" (up to 2 page keys from: ${Object.keys(SITE_LINKS).join(", ")}, only when useful).`;

const TOOLS: Anthropic.Tool[] = [
  {
    name: "search_songs",
    description:
      "Search the Davimaxx karaoke catalogue. Returns real tracks with id, title, artist, genres, moods, duration and whether they are Premium. Use query for titles, artists or genres; mood for feelings (calm, romantic, sad, focus, chill, party, groovy, happy, energetic, night, elegant). Use popular=true for crowd favourites.",
    strict: true,
    input_schema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Title, artist, genre or free text. Empty string if only a mood is given." },
        mood: { type: "string", description: "One mood word, or empty string." },
        popular: { type: "boolean", description: "True to return popular picks instead of searching." },
      },
      required: ["query", "mood", "popular"],
      additionalProperties: false,
    },
  },
];

const FORMAT = {
  type: "json_schema" as const,
  schema: {
    type: "object",
    properties: {
      reply: { type: "string" },
      lang: { type: "string", enum: ["en", "fr"] },
      song_ids: { type: "array", items: { type: "string" } },
      link_keys: { type: "array", items: { type: "string" } },
    },
    required: ["reply", "lang", "song_ids", "link_keys"],
    additionalProperties: false,
  },
};

function runTool(input: { query?: string; mood?: string; popular?: boolean }) {
  const list = input.popular ? popularSongs(5) : searchSongs(input.query ?? "", input.mood || undefined, 6);
  return list.length ? list : [];
}

export const claudeAvailable = () => Boolean(process.env.ANTHROPIC_API_KEY);

export async function claudeReply(history: HostTurn[], lang: HostLang): Promise<HostReply> {
  const client = new Anthropic();
  const messages: Anthropic.Beta.BetaMessageParam[] = history.map((h, i) => ({
    role: h.role,
    content: i === history.length - 1 && h.role === "user" ? `${h.content}\n\n(preferred language: ${lang})` : h.content,
  }));

  for (let step = 0; step < 4; step++) {
    const res = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: SYSTEM,
      tools: TOOLS,
      output_config: { effort: "low", format: FORMAT },
      messages,
    });
    if (res.stop_reason === "refusal") throw new Error("refusal");
    if (res.stop_reason === "tool_use") {
      messages.push({ role: "assistant", content: res.content });
      messages.push({
        role: "user",
        content: res.content
          .filter((b): b is Anthropic.Beta.BetaToolUseBlock => b.type === "tool_use")
          .map((b) => ({
            type: "tool_result" as const,
            tool_use_id: b.id,
            content: JSON.stringify(runTool(b.input as { query?: string; mood?: string; popular?: boolean })),
          })),
      });
      continue;
    }
    const text = res.content.map((b) => (b.type === "text" ? b.text : "")).join("");
    const out = JSON.parse(text) as { reply: string; lang: HostLang; song_ids: string[]; link_keys: string[] };
    const replyLang: HostLang = out.lang === "fr" ? "fr" : "en";
    return {
      reply: out.reply,
      lang: replyLang,
      // Only real catalogue songs and known pages get through.
      songs: out.song_ids.map(songById).filter((s): s is (typeof HOST_SONGS)[number] => Boolean(s)).slice(0, 4),
      links: out.link_keys.map((k) => link(k, replyLang)).filter((l): l is NonNullable<typeof l> => Boolean(l)).slice(0, 2),
      source: "claude",
    };
  }
  throw new Error("too many tool steps");
}
