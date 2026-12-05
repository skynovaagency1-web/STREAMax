"use client";

import type { HostLang } from "./types";

/* Voice in and out, using the browser's own speech engines (free, no keys).
 * Speech-to-text: Web Speech API (Chrome, Edge, Safari). Text-to-speech: speechSynthesis.
 * The avatar's mouth follows a syllable envelope driven by the speech's word boundaries. */

const LOCALE: Record<HostLang, string> = { en: "en-US", fr: "fr-FR" };

// Natural-sounding male voices first, by name, on the main platforms.
const PREFERRED: Record<HostLang, RegExp[]> = {
  en: [/Google UK English Male/i, /Microsoft (Guy|Andrew|Brian|Christopher|Eric).*(Natural|Online)/i, /\b(Daniel|Alex|Aaron|Arthur|Evan|Nathan|Reed|Tom)\b.*(Premium|Enhanced)?/i, /Natural/i, /Google US English/i],
  fr: [/Microsoft (Henri|Remy|Rémy|Denise).*(Natural|Online)/i, /\b(Thomas|Nicolas|Henri|Rémy)\b/i, /Google français/i, /Natural/i],
};

function voicesReady(): Promise<SpeechSynthesisVoice[]> {
  const s = window.speechSynthesis;
  const now = s.getVoices();
  if (now.length) return Promise.resolve(now);
  return new Promise((res) => {
    const done = () => res(s.getVoices());
    s.addEventListener("voiceschanged", done, { once: true });
    setTimeout(done, 1200);
  });
}

export async function pickVoice(lang: HostLang): Promise<SpeechSynthesisVoice | null> {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  const all = await voicesReady();
  const mine = all.filter((v) => v.lang.toLowerCase().startsWith(lang));
  for (const re of PREFERRED[lang]) {
    const v = mine.find((x) => re.test(x.name));
    if (v) return v;
  }
  return mine.find((v) => v.localService) ?? mine[0] ?? null;
}

export const canSpeak = () => typeof window !== "undefined" && "speechSynthesis" in window;
export const canListen = () =>
  typeof window !== "undefined" && Boolean((window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown }).SpeechRecognition || (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition);

/** Speaks text. `mouth.current` gets a 0..1 openness value every frame until the speech ends. */
export function speak(text: string, lang: HostLang, mouth: { current: number }, voice: SpeechSynthesisVoice | null, onEnd: () => void) {
  const s = window.speechSynthesis;
  s.cancel();
  // Speak sentence by sentence: long utterances get cut off in some browsers.
  const parts = text.match(/[^.!?…]+[.!?…]*\s*/g) ?? [text];
  let stopped = false;
  let wordAt = 0;
  let speaking = false;
  let raf = 0;
  const t0 = performance.now();
  const tick = () => {
    const t = (performance.now() - t0) / 1000;
    if (speaking) {
      // syllables at about 5.5 per second, louder just after a word starts
      const syll = Math.abs(Math.sin(t * Math.PI * 5.5));
      const accent = Math.max(0, 1 - (performance.now() - wordAt) / 260);
      mouth.current = Math.min(1, 0.2 + syll * 0.55 + accent * 0.35);
    } else mouth.current *= 0.8;
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);

  const finish = () => {
    cancelAnimationFrame(raf);
    mouth.current = 0;
    onEnd();
  };
  let i = 0;
  const next = () => {
    if (stopped) return;
    if (i >= parts.length) return finish();
    const u = new SpeechSynthesisUtterance(parts[i++].trim());
    u.lang = voice?.lang ?? LOCALE[lang];
    if (voice) u.voice = voice;
    u.rate = lang === "fr" ? 1.04 : 1.02;
    u.pitch = 0.92;
    u.onstart = () => {
      speaking = true;
      wordAt = performance.now();
    };
    u.onboundary = () => (wordAt = performance.now());
    u.onend = () => {
      speaking = false;
      next();
    };
    u.onerror = () => {
      speaking = false;
      next();
    };
    s.speak(u);
  };
  next();
  return () => {
    stopped = true;
    s.cancel();
    cancelAnimationFrame(raf);
    mouth.current = 0;
  };
}

type Rec = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
};

/** Listens once. Calls onInterim while the visitor talks and onFinal with the full sentence. */
export function listen(lang: HostLang, h: { onInterim: (t: string) => void; onFinal: (t: string) => void; onEnd: () => void; onError: (code: string) => void }) {
  const W = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
  const Ctor = W.SpeechRecognition ?? W.webkitSpeechRecognition;
  if (!Ctor) {
    h.onError("unsupported");
    h.onEnd();
    return () => undefined;
  }
  const r = new Ctor();
  r.lang = LOCALE[lang];
  r.interimResults = true;
  r.continuous = false;
  let final = "";
  r.onresult = (e) => {
    let interim = "";
    for (let k = e.resultIndex; k < e.results.length; k++) {
      const res = e.results[k];
      if (res.isFinal) final += res[0].transcript;
      else interim += res[0].transcript;
    }
    h.onInterim((final + interim).trim());
  };
  r.onerror = (e) => h.onError(e.error);
  r.onend = () => {
    if (final.trim()) h.onFinal(final.trim());
    h.onEnd();
  };
  r.start();
  return () => r.abort();
}
