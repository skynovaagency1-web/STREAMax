"use client";

import type { HostLang } from "./types";
import { IDLE, REST, mix, timeline, type Key, type Shape } from "./visemes";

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

/**
 * Speaks text. `mouth.current` gets a 0..1 level and `shape.current` the lip shape every frame,
 * following a letter-by-letter viseme timeline that re-aligns on each spoken word.
 */
export function speak(
  text: string,
  lang: HostLang,
  mouth: { current: number },
  voice: SpeechSynthesisVoice | null,
  onEnd: () => void,
  shape?: { current: Shape },
) {
  const s = window.speechSynthesis;
  s.cancel();
  // Speak sentence by sentence: long utterances get cut off in some browsers.
  const parts = text.match(/[^.!?…]+[.!?…]*\s*/g) ?? [text];
  const rate = lang === "fr" ? 1.04 : 1.02;
  let stopped = false;
  let raf = 0;
  let keys: Key[] = [];
  let startAt = 0; // timeline origin (ms, performance.now)
  let speaking = false;
  let gotBoundary = false;
  let cur: Shape = { ...IDLE };

  const tick = () => {
    let target: Shape = speaking ? REST : IDLE;
    if (speaking && keys.length) {
      const el = performance.now() - startAt;
      let k = 0;
      while (k < keys.length - 1 && keys[k + 1].t <= el) k++;
      const a = keys[k];
      const b = keys[Math.min(k + 1, keys.length - 1)];
      const span = Math.max(1, b.t - a.t);
      const f = Math.min(1, Math.max(0, (el - a.t) / span));
      // hold each shape, then blend into the next over the last 40% (coarticulation)
      target = mix(a.s, b.s, Math.max(0, (f - 0.6) / 0.4));
      if (!gotBoundary && el > keys[keys.length - 1].t) target = REST; // voice slower than estimate
    }
    // lips move fast but not instantly (~50 ms)
    cur = mix(cur, target, 0.42);
    if (shape) shape.current = cur;
    mouth.current = Math.min(1, cur.open * 0.9 + cur.round * 0.3 + (speaking ? 0.1 : 0));
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);

  const finish = () => {
    cancelAnimationFrame(raf);
    mouth.current = 0;
    if (shape) shape.current = { ...IDLE };
    onEnd();
  };
  let i = 0;
  const next = () => {
    if (stopped) return;
    if (i >= parts.length) return finish();
    const part = parts[i++].trim();
    const u = new SpeechSynthesisUtterance(part);
    u.lang = voice?.lang ?? LOCALE[lang];
    if (voice) u.voice = voice;
    u.rate = rate;
    u.pitch = 0.92;
    u.onstart = () => {
      keys = timeline(part, rate);
      startAt = performance.now();
      speaking = true;
      gotBoundary = false;
    };
    // Re-align: jump the timeline to the word the voice has just started.
    u.onboundary = (e) => {
      if (e.name && e.name !== "word") return;
      gotBoundary = true;
      const key = keys.find((k) => k.char >= e.charIndex);
      if (key) startAt = performance.now() - key.t;
    };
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
    if (shape) shape.current = { ...IDLE };
  };
}

/** Lip-syncs text without sound (voice off): same timeline, estimated timing. */
export function mime(text: string, mouth: { current: number }, shape: { current: Shape }, onEnd: () => void) {
  const keys = timeline(text, 1.05);
  const start = performance.now();
  let raf = 0;
  let cur: Shape = { ...IDLE };
  const tick = () => {
    const el = performance.now() - start;
    if (el > keys[keys.length - 1].t + 150) {
      shape.current = { ...IDLE };
      mouth.current = 0;
      return onEnd();
    }
    let k = 0;
    while (k < keys.length - 1 && keys[k + 1].t <= el) k++;
    const a = keys[k];
    const b = keys[Math.min(k + 1, keys.length - 1)];
    const f = Math.min(1, Math.max(0, (el - a.t) / Math.max(1, b.t - a.t)));
    cur = mix(cur, mix(a.s, b.s, Math.max(0, (f - 0.6) / 0.4)), 0.42);
    shape.current = cur;
    mouth.current = Math.min(1, cur.open * 0.9 + cur.round * 0.3 + 0.1);
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(raf);
    shape.current = { ...IDLE };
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
