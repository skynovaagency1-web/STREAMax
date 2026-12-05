# Davi, the AI karaoke host

Lives at the top of `/music/karaoke`. Visitors can see him, hear him, talk or type to him in
English or French, and load the songs he suggests straight into the karaoke booth.

## Architecture

| Part | File | What it does |
|---|---|---|
| Living portrait | `components/music/host/hostAvatar3d.ts` | three.js plane + fragment shader that warps the photo: jaw drop (lip sync), blinks, head nod/tilt, hand gesture, breathing, drifting red smoke, neon edge light for listening/speaking. Falls back to the still photo without WebGL. |
| Host UI | `components/music/host/KaraokeHost.tsx` | Welcome / idle / listening / thinking / speaking states, chat, mic button (tap again or while he talks to interrupt), EN/FR switch, voice on/off, restart, quick chips, song cards with "Sing it". |
| Voice | `lib/host/voice.ts` | Browser speech-to-text (Web Speech API) and text-to-speech (`speechSynthesis`), picking natural male EN/FR voices. The mouth follows a syllable envelope driven by word-boundary events. |
| Brain (AI) | `lib/host/claude.ts`, `app/api/host/route.ts` | Server route. With `ANTHROPIC_API_KEY` set, Claude answers in character, calls a `search_songs` tool on the real catalogue, and returns structured JSON (reply, language, song ids, page links). Song ids and links are checked against the catalogue before they reach the browser. 20 messages/minute per visitor. |
| Brain (built-in) | `lib/host/brain.ts`, `lib/host/catalog.ts` | Works with no key and no network: mood search, popular picks, challenges, tips, how-to, navigation, EN/FR detection. Also the fallback if Claude fails. |

Honesty rules (both brains): only real catalogue songs, no claims of playing, searching or hearing
anything the site can't do, and a clear answer when someone asks for a chart hit (the catalogue
is public-domain / Creative Commons music only).

## Setup

Nothing is needed for the built-in host. To switch on the AI host:

1. Create an API key in the Claude Console (console.anthropic.com → API keys). This is a paid,
   pay-as-you-go service; set a monthly spend limit there.
2. Cloudflare dashboard → Workers & Pages → `streamax` → Settings → Variables and Secrets →
   Add → type **Secret**, name `ANTHROPIC_API_KEY`, paste the key → Deploy.
3. Optional: variable `HOST_MODEL` to use another Claude model (default `claude-opus-5-5`).

Local development: put `ANTHROPIC_API_KEY=...` in `apps/web/.env.local`, then `npm run dev`.

The badge in the chat header shows "AI host" when Claude answered and "Built-in host" otherwise.

## Browser support

- Speaking to Davi: Chrome, Edge, Safari (desktop and iOS). Firefox has no speech recognition:
  visitors type instead, and the host says so.
- Davi's voice: every modern browser. Browsers only allow speech after a first tap or key press,
  so the welcome is shown as text and spoken on the first interaction ("Tap to hear Davi").
- Voice quality depends on the device's installed voices (Google, Microsoft Natural, Apple
  Enhanced voices sound best).

## Upgrades that need paid services

- **More natural voice**: a cloud text-to-speech API (e.g. ElevenLabs or OpenAI TTS) behind a new
  server route, returning audio. Feed that audio through an `AnalyserNode` into `mouth.current`
  for amplitude-accurate lip sync.
- **Full 3D talking head** (real head turns, viseme-accurate lips): a streaming avatar service
  (e.g. HeyGen, D-ID, Simli) or a rigged 3D model generated from the portrait. Both need an
  account and a key; swap `hostAvatar3d.ts` for their player.

## Image

`public/music/host.jpg` is the portrait supplied by the site owner. The face map in
`hostAvatar3d.ts` (mouth, eyes, mic, hand) uses pixel positions in that picture: replacing the
photo means updating those numbers.
