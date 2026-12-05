"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { WELCOME, localReply } from "@/lib/host/brain";
import type { HostLang, HostLink, HostReply, HostSong } from "@/lib/host/types";
import { canListen, canSpeak, listen, pickVoice, speak } from "@/lib/host/voice";
import type { HostMode } from "./hostAvatar3d";

type Msg = { role: "user" | "assistant"; content: string; songs?: HostSong[]; links?: HostLink[] };

const UI = {
  en: {
    title: "Your host",
    states: { welcome: "Welcome", idle: "Ready", listening: "Listening…", thinking: "Thinking…", speaking: "Speaking" },
    placeholder: "Ask for a song, a mood, a challenge…",
    send: "Send",
    talk: "Talk",
    stop: "Stop",
    hear: "Tap to hear Davi",
    voiceOn: "Voice on",
    voiceOff: "Voice off",
    restart: "Restart",
    sing: "Sing it",
    premium: "Premium",
    noMic: "Voice input isn't supported in this browser. Type instead, or try Chrome, Edge or Safari.",
    micDenied: "I can't hear you: the microphone is blocked. Allow it in your browser, or type instead.",
    chips: ["Something chill", "Party mood", "Romantic", "Give me a challenge", "Singing tip", "How does it work?"],
    ai: "AI host",
    basic: "Built-in host",
  },
  fr: {
    title: "Ton animateur",
    states: { welcome: "Bienvenue", idle: "Prêt", listening: "J'écoute…", thinking: "Je réfléchis…", speaking: "Je parle" },
    placeholder: "Demande une chanson, une ambiance, un défi…",
    send: "Envoyer",
    talk: "Parler",
    stop: "Stop",
    hear: "Touche pour entendre Davi",
    voiceOn: "Voix activée",
    voiceOff: "Voix coupée",
    restart: "Recommencer",
    sing: "Chanter",
    premium: "Premium",
    noMic: "La saisie vocale n'est pas prise en charge ici. Écris plutôt, ou essaie Chrome, Edge ou Safari.",
    micDenied: "Je ne t'entends pas : le micro est bloqué. Autorise-le dans ton navigateur, ou écris.",
    chips: ["Un truc chill", "Ambiance fête", "Romantique", "Lance-moi un défi", "Une astuce de chant", "Comment ça marche ?"],
    ai: "Animateur IA",
    basic: "Animateur intégré",
  },
} as const;

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;

/** Bars that move with the host's voice (or the visitor's, while listening). */
function SoundWave({ level, active }: { level: { current: number }; active: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    const bars = Array.from(ref.current?.children ?? []) as HTMLElement[];
    const tick = (now: number) => {
      const t = now / 1000;
      bars.forEach((b, i) => {
        const v = active ? 0.25 + level.current * 0.75 * (0.6 + 0.4 * Math.sin(t * 9 + i * 1.3)) : 0.12 + 0.05 * Math.sin(t * 2 + i);
        b.style.transform = `scaleY(${Math.max(0.08, v)})`;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [level, active]);
  return (
    <div ref={ref} className="flex h-8 items-center gap-[3px]" aria-hidden>
      {Array.from({ length: 18 }, (_, i) => (
        <span key={i} className="h-full w-[3px] origin-center rounded-full bg-gradient-to-t from-[#ff2d55] via-[#ff4fa3] to-[#a855f7] transition-transform duration-75" />
      ))}
    </div>
  );
}

/**
 * The AI karaoke host: a living portrait that welcomes visitors, listens (speech-to-text),
 * answers in English or French with a voice and lip-synced mouth, and offers real catalogue
 * songs that load straight into the booth.
 */
export function KaraokeHost({ playable }: { playable: string[] }) {
  const [lang, setLang] = useState<HostLang>("en");
  const [mode, setModeState] = useState<HostMode>("welcome");
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [interim, setInterim] = useState("");
  const [voiceOn, setVoiceOn] = useState(true);
  const [heard, setHeard] = useState(false); // welcome spoken aloud yet?
  const [notice, setNotice] = useState<string | null>(null);
  const [source, setSource] = useState<"claude" | "local" | null>(null);
  const [ready, setReady] = useState(false);
  const [forceLang, setForceLang] = useState(false);
  const [hasVoice, setHasVoice] = useState(false);

  const canvas = useRef<HTMLCanvasElement>(null);
  const mouth = useRef(0);
  const micLevel = useRef(0);
  const modeRef = useRef<HostMode>("welcome");
  const stopSpeech = useRef<(() => void) | null>(null);
  const stopListen = useRef<(() => void) | null>(null);
  const voice = useRef<SpeechSynthesisVoice | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const langRef = useRef<HostLang>("en");
  const ui = UI[lang];

  const setMode = (m: HostMode) => {
    modeRef.current = m;
    setModeState(m);
  };

  // language: saved choice, else the browser's
  useEffect(() => {
    const saved = localStorage.getItem("davimax.host.lang");
    const l: HostLang = saved === "fr" || saved === "en" ? saved : navigator.language.toLowerCase().startsWith("fr") ? "fr" : "en";
    setLang(l);
    langRef.current = l;
    setForceLang(Boolean(saved));
    setVoiceOn(localStorage.getItem("davimax.host.voice") !== "off");
    setHasVoice(canSpeak());
    setMsgs([{ role: "assistant", content: WELCOME[l] }]);
    const t = setTimeout(() => modeRef.current === "welcome" && setMode("idle"), 4500);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    langRef.current = lang;
    void pickVoice(lang).then((v) => (voice.current = v));
  }, [lang]);

  // the living portrait
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let dispose: (() => void) | undefined;
    let off = false;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    import("./hostAvatar3d")
      .then((m) => {
        if (off) return;
        try {
          dispose = m.mountHost(el, "/music/host.jpg", { mouth, mode: modeRef }, { reduce, onReady: () => setReady(true) });
        } catch {
          /* no WebGL: the still photo below stays */
        }
      })
      .catch(() => undefined);
    return () => {
      off = true;
      dispose?.();
    };
  }, []);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [msgs, interim]);

  const say = useCallback(
    (text: string, l: HostLang) => {
      stopSpeech.current?.();
      if (!voiceOn || !canSpeak()) {
        // no voice: still animate the mouth briefly so the host feels alive
        setMode("speaking");
        const words = text.split(/\s+/).length;
        let t = 0;
        const iv = setInterval(() => {
          t += 0.05;
          mouth.current = 0.25 + Math.abs(Math.sin(t * 17)) * 0.5;
        }, 50);
        const end = setTimeout(() => {
          clearInterval(iv);
          mouth.current = 0;
          setMode("idle");
        }, Math.min(6000, words * 280));
        stopSpeech.current = () => {
          clearInterval(iv);
          clearTimeout(end);
          mouth.current = 0;
        };
        return;
      }
      setMode("speaking");
      void pickVoice(l).then((v) => {
        voice.current = v;
        stopSpeech.current = speak(text, l, mouth, v, () => {
          stopSpeech.current = null;
          if (modeRef.current === "speaking") setMode("idle");
        });
      });
    },
    [voiceOn],
  );

  // Browsers only allow speech after a click or key press: speak the welcome on the first one.
  useEffect(() => {
    if (heard || !voiceOn) return;
    const first = (e: Event) => {
      if ((e.target as HTMLElement)?.closest?.("[data-host-control]")) return; // the control handles it
      setHeard(true);
      say(WELCOME[langRef.current], langRef.current);
    };
    window.addEventListener("pointerdown", first, { once: true });
    window.addEventListener("keydown", first, { once: true });
    return () => {
      window.removeEventListener("pointerdown", first);
      window.removeEventListener("keydown", first);
    };
  }, [heard, voiceOn, say]);

  const interrupt = () => {
    stopSpeech.current?.();
    stopSpeech.current = null;
    stopListen.current?.();
    stopListen.current = null;
    mouth.current = 0;
  };

  const send = async (raw: string) => {
    const text = raw.trim();
    if (!text) return;
    interrupt();
    setHeard(true);
    setNotice(null);
    setInput("");
    setInterim("");
    const history = [...msgs, { role: "user" as const, content: text }];
    setMsgs(history);
    setMode("thinking");
    let r: HostReply;
    try {
      const res = await fetch("/api/host", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ messages: history.map(({ role, content }) => ({ role, content })), lang: langRef.current, forceLang }),
      });
      r = (await res.json()) as HostReply;
      if (!r?.reply) throw new Error("empty");
    } catch {
      r = localReply(text, langRef.current, forceLang); // offline: the built-in host answers
    }
    setSource(r.source);
    if (r.lang !== langRef.current) {
      setLang(r.lang);
      langRef.current = r.lang;
    }
    setMsgs((m) => [...m, { role: "assistant", content: r.reply, songs: r.songs, links: r.links }]);
    say(r.reply, r.lang);
  };

  const talk = () => {
    if (modeRef.current === "listening") {
      stopListen.current?.();
      return;
    }
    interrupt();
    setHeard(true);
    if (!canListen()) {
      setNotice(ui.noMic);
      return;
    }
    setNotice(null);
    setMode("listening");
    let iv = 0;
    iv = window.setInterval(() => (micLevel.current = 0.3 + Math.random() * 0.5), 90);
    stopListen.current = listen(langRef.current, {
      onInterim: setInterim,
      onFinal: (t) => void send(t),
      onError: (code) => {
        if (code === "not-allowed" || code === "service-not-allowed") setNotice(ui.micDenied);
      },
      onEnd: () => {
        clearInterval(iv);
        micLevel.current = 0;
        stopListen.current = null;
        if (modeRef.current === "listening") setMode("idle");
        setInterim("");
      },
    });
  };

  const switchLang = (l: HostLang) => {
    interrupt();
    setLang(l);
    langRef.current = l;
    setForceLang(true);
    localStorage.setItem("davimax.host.lang", l);
    const hello = WELCOME[l];
    setMsgs((m) => [...m, { role: "assistant", content: hello }]);
    setHeard(true);
    say(hello, l);
  };

  const restart = () => {
    interrupt();
    setMsgs([{ role: "assistant", content: WELCOME[langRef.current] }]);
    setMode("welcome");
    setHeard(true);
    say(WELCOME[langRef.current], langRef.current);
  };

  const toggleVoice = () => {
    const v = !voiceOn;
    setVoiceOn(v);
    localStorage.setItem("davimax.host.voice", v ? "on" : "off");
    if (!v) interrupt();
  };

  const singIt = (s: HostSong) => {
    window.dispatchEvent(new CustomEvent("davimax:karaoke-pick", { detail: { id: s.id } }));
    document.getElementById("booth")?.scrollIntoView({ behavior: "smooth" });
  };

  const speaking = mode === "speaking";
  const listening = mode === "listening";

  return (
    <section className="host-stage relative mx-auto max-w-[1300px] px-4 pt-4 sm:px-8" aria-label="Karaoke host">
      <div className="relative overflow-hidden rounded-[32px] bg-[#0b0608] text-[#fff] ring-1 ring-[#fff]/10">
        {/* neon smoke backdrop */}
        <div className="host-smoke pointer-events-none absolute inset-0" aria-hidden />

        <div className="relative grid gap-0 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
          {/* Avatar */}
          <div className="relative">
            <div className="relative aspect-[1312/1199] w-full overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/music/host.jpg" alt="Davi, the Davimax karaoke host" className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${ready ? "opacity-0" : "opacity-100"}`} />
              <canvas ref={canvas} className={`absolute inset-0 h-full w-full transition-opacity duration-700 ${ready ? "opacity-100" : "opacity-0"}`} aria-hidden />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-[#0b0608] to-transparent lg:hidden" />
            </div>
            {/* name + state */}
            <div className="absolute top-4 left-4 flex items-center gap-2">
              <span className="rounded-full border border-[#fff]/15 bg-black/40 px-3 py-1.5 font-mono text-[10px] tracking-[0.2em] uppercase backdrop-blur-md">Davi · {ui.title}</span>
              <span
                className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs backdrop-blur-md ${listening ? "bg-[#a855f7]/30 text-[#fff] ring-1 ring-[#a855f7]/60" : speaking ? "bg-[#ff2d55]/30 ring-1 ring-[#ff4fa3]/60" : "bg-black/40 ring-1 ring-[#fff]/15"}`}
                aria-live="polite"
              >
                <span className={`h-1.5 w-1.5 rounded-full ${listening ? "animate-pulse bg-[#c084fc]" : speaking ? "animate-pulse bg-[#ff4fa3]" : mode === "thinking" ? "animate-ping bg-[#fff]" : "bg-emerald-400"}`} />
                {ui.states[mode]}
              </span>
            </div>
            <div className="absolute right-4 bottom-4 left-4 flex items-center justify-between gap-3">
              <SoundWave level={listening ? micLevel : mouth} active={speaking || listening} />
              {!heard && voiceOn && hasVoice && (
                <button
                  data-host-control
                  onClick={() => {
                    setHeard(true);
                    say(WELCOME[langRef.current], langRef.current);
                  }}
                  className="host-btn rounded-full px-4 py-2 text-sm"
                >
                  ▶ {ui.hear}
                </button>
              )}
            </div>
          </div>

          {/* Conversation */}
          <div className="relative min-h-[560px] min-w-0 border-[#fff]/10 lg:min-h-0 lg:border-l">
          <div className="flex h-full flex-col p-4 sm:p-6 lg:absolute lg:inset-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex rounded-full border border-[#fff]/15 bg-[#fff]/5 p-1 text-xs" role="group" aria-label="Language">
                {(["en", "fr"] as const).map((l) => (
                  <button key={l} data-host-control onClick={() => switchLang(l)} aria-pressed={lang === l} className={`rounded-full px-3 py-1.5 transition ${lang === l ? "bg-gradient-to-r from-[#ff2d55] to-[#a855f7] text-[#fff]" : "text-[#fff]/70 hover:text-[#fff]"}`}>
                    {l === "en" ? "English" : "Français"}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1.5 text-xs">
                {source && <span className="hidden rounded-full bg-[#fff]/5 px-2.5 py-1 whitespace-nowrap text-[#fff]/50 sm:inline">{source === "claude" ? ui.ai : ui.basic}</span>}
                <button data-host-control onClick={toggleVoice} className="whitespace-nowrap rounded-full border border-[#fff]/15 px-3 py-1.5 text-[#fff]/80 hover:bg-[#fff]/10" aria-pressed={voiceOn}>
                  {voiceOn ? "🔊 " + ui.voiceOn : "🔇 " + ui.voiceOff}
                </button>
                <button data-host-control onClick={restart} className="whitespace-nowrap rounded-full border border-[#fff]/15 px-3 py-1.5 text-[#fff]/80 hover:bg-[#fff]/10">
                  ↺ {ui.restart}
                </button>
              </div>
            </div>

            <div ref={scroller} className="no-scrollbar mt-4 max-h-[440px] min-h-0 flex-1 space-y-3 overflow-y-auto pr-1 lg:max-h-none" aria-live="polite">
              {msgs.map((m, i) => (
                <div key={i} className={m.role === "user" ? "flex justify-end" : ""}>
                  <div className={`max-w-[88%] rounded-3xl px-4 py-3 text-sm leading-relaxed ${m.role === "user" ? "rounded-br-md bg-gradient-to-br from-[#ff2d55] to-[#c0267a] text-[#fff]" : "rounded-bl-md border border-[#fff]/10 bg-[#fff]/[0.06] backdrop-blur-md"}`}>
                    {m.content}
                    {m.songs && m.songs.length > 0 && (
                      <ul className="mt-3 space-y-1.5">
                        {m.songs.map((s) => {
                          const ok = playable.includes(s.id);
                          return (
                            <li key={s.id} className="flex items-center gap-3 rounded-2xl border border-[#fff]/10 bg-black/30 px-3 py-2">
                              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#ff2d55] to-[#a855f7] text-xs">♪</span>
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-[13px]">{s.title}</span>
                                <span className="block truncate text-[11px] text-[#fff]/55">
                                  {s.artist} · {fmt(s.durationSec)}
                                </span>
                              </span>
                              {ok ? (
                                <button onClick={() => singIt(s)} className="host-btn shrink-0 rounded-full px-3 py-1.5 text-xs">
                                  🎤 {ui.sing}
                                </button>
                              ) : (
                                <Link href="/music/premium" className="shrink-0 rounded-full border border-[#fff]/20 px-3 py-1.5 text-xs text-[#fff]/80">
                                  {ui.premium}
                                </Link>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    )}
                    {m.links && m.links.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {m.links.map((l) => (
                          <Link key={l.href} href={l.href} className="rounded-full border border-[#ff4fa3]/40 px-3 py-1 text-xs text-[#ffc2dc] hover:bg-[#ff4fa3]/10">
                            {l.label} →
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {interim && (
                <div className="flex justify-end">
                  <div className="max-w-[88%] rounded-3xl rounded-br-md border border-dashed border-[#c084fc]/60 px-4 py-3 text-sm text-[#fff]/80 italic">{interim}</div>
                </div>
              )}
              {mode === "thinking" && (
                <div className="flex gap-1 px-2 py-2" aria-hidden>
                  {[0, 1, 2].map((k) => (
                    <span key={k} className="h-2 w-2 animate-bounce rounded-full bg-[#ff4fa3]" style={{ animationDelay: `${k * 120}ms` }} />
                  ))}
                </div>
              )}
            </div>

            <div className="no-scrollbar mt-3 flex gap-1.5 overflow-x-auto pb-1">
              {ui.chips.map((c) => (
                <button key={c} data-host-control onClick={() => void send(c)} className="shrink-0 rounded-full border border-[#fff]/15 bg-[#fff]/5 px-3 py-1.5 text-xs text-[#fff]/85 hover:border-[#ff4fa3]/60 hover:bg-[#ff4fa3]/10">
                  {c}
                </button>
              ))}
            </div>

            {notice && <p className="mt-2 rounded-2xl bg-[#ff2d55]/15 px-3 py-2 text-xs text-[#ffc2cf]">{notice}</p>}

            <form
              className="mt-3 flex items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                void send(input);
              }}
            >
              <button
                type="button"
                data-host-control
                onClick={speaking ? interrupt : talk}
                className={`host-mic relative grid h-14 w-14 shrink-0 place-items-center rounded-full text-[#fff] ${listening ? "is-listening" : ""}`}
                aria-label={speaking ? ui.stop : listening ? ui.stop : ui.talk}
                title={speaking ? ui.stop : ui.talk}
              >
                {speaking ? (
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden>
                    <rect x="6" y="6" width="12" height="12" rx="2" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
                    <rect x="9" y="3" width="6" height="11" rx="3" />
                    <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
                  </svg>
                )}
              </button>
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={ui.placeholder}
                className="min-w-0 flex-1 rounded-full border border-[#fff]/15 bg-[#fff]/[0.06] px-5 py-3.5 text-sm text-[#fff] outline-none placeholder:text-[#fff]/40 focus:border-[#ff4fa3]/70"
                aria-label={ui.placeholder}
                maxLength={500}
              />
              <button type="submit" data-host-control className="host-btn shrink-0 rounded-full px-5 py-3.5 text-sm font-medium" disabled={!input.trim()}>
                {ui.send}
              </button>
            </form>
          </div>
          </div>
        </div>
      </div>
    </section>
  );
}
