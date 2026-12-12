"use client";

import { useEffect, useRef, useState } from "react";
import { useMusic } from "./MusicProvider";
import { PlayerBar } from "./PlayerBar";
import { img } from "@/lib/img";

/** Length of the stage intro. The track fades in when it ends. */
export const INTRO_MS = 1900;

// One audio graph per page: an <audio> element can only be wired to Web Audio once.
let actx: AudioContext | null = null;
let analyser: AnalyserNode | null = null;
let source: MediaElementAudioSourceNode | null = null;
let eqNodes: BiquadFilterNode[] = [];
const EQ_KEY = "davimax.music.eq";

/** Saved equaliser gains in dB: bass, mid, treble. */
export function loadEq(): [number, number, number] {
  try {
    const v = JSON.parse(localStorage.getItem(EQ_KEY) ?? "null");
    if (Array.isArray(v) && v.length === 3) return v.map((x) => Math.max(-12, Math.min(12, Number(x) || 0))) as [number, number, number];
  } catch {}
  return [0, 0, 0];
}

/** Set the equaliser (dB, -12..12). Applies at once when the audio graph exists, and is saved for next time. */
export function applyEq(g: [number, number, number]) {
  try {
    localStorage.setItem(EQ_KEY, JSON.stringify(g));
  } catch {}
  eqNodes.forEach((n, i) => n.gain.setTargetAtTime(g[i], n.context.currentTime, 0.05));
}

/** Live bass / mid / treble levels (0..1) from the analyser, or null before the audio graph exists. */
export function readBands(): [number, number, number] | null {
  if (!analyser) return null;
  const d = new Uint8Array(analyser.frequencyBinCount);
  analyser.getByteFrequencyData(d);
  const band = (a: number, b: number) => {
    let s = 0;
    for (let i = a; i <= b; i++) s += d[i];
    return s / (b - a + 1) / 255;
  };
  return [band(1, 8), band(9, 60), band(61, 200)];
}

/** Fetch the three.js scene ahead of time so the intro starts on the click. */
export function preloadHeadset() {
  import("./headset3d").catch(() => {});
  import("./particles3d").catch(() => {});
}

export function audioGraphReady() {
  return source !== null;
}

/** Wire the player to an analyser, only once the track has loaded with CORS (else Web Audio would mute it). */
export function ensureGraph(a: HTMLAudioElement) {
  if (analyser) return analyser;
  if (a.getAttribute("crossorigin") === null || a.readyState < 2) return null;
  try {
    actx = new AudioContext();
    source = actx.createMediaElementSource(a);
    analyser = actx.createAnalyser();
    analyser.fftSize = 1024;
    analyser.smoothingTimeConstant = 0.7;
    // Three-band equaliser between the player and the analyser.
    const g = loadEq();
    eqNodes = ([["lowshelf", 120], ["peaking", 1000], ["highshelf", 6000]] as const).map(([type, f], i) => {
      const n = actx!.createBiquadFilter();
      n.type = type;
      n.frequency.value = f;
      n.gain.value = g[i];
      return n;
    });
    source.connect(eqNodes[0]);
    eqNodes[0].connect(eqNodes[1]);
    eqNodes[1].connect(eqNodes[2]);
    eqNodes[2].connect(analyser);
    analyser.connect(actx.destination);
    actx.resume().catch(() => {});
  } catch {
    analyser = null;
  }
  return analyser;
}

type Mode = "dance" | "portrait" | "vinyl" | "liquid";
const MODE_KEY = "davimax.stage.mode3"; // bumped when the Dance scene arrived, so slow tracks open on it
/** Particle portraits by artist gender. Add "/music/portrait-f.png" here when the lady portrait arrives. */
const PORTRAITS: Partial<Record<"male" | "female", string>> = { male: "/music/portrait-m.png" };
const CLASSICAL = /classical|baroque|piano|orchestra|opera|choral|romantic|chamber/i;
/** Slow music gets the dancing couple: nocturnes, adagios, ballads, lullabies... */
const SLOW = /nocturne|lento|adagio|andante|largo|larghetto|ballad|lullaby|berceuse|slow|aria|sarabande|romance|waltz|valse/i;

type Levels = { current: [number, number, number] };
type Spectrum = { current: Uint8Array | null };

function fmt(s: number) {
  if (!Number.isFinite(s) || s < 0) s = 0;
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
}

/**
 * "Now playing" stage, two scenes:
 *  - Vinyl (classical, piano...): a record rises above a dark studio panel with a wave of thin
 *    vertical lines that moves with the music (after the user's recording-studio reference).
 *  - Liquid (other music): a large realistic three.js headset among liquid-glass and frosted
 *    blobs that swell with the bass, ripple with the highs (after the user's glass-drop and
 *    gradient-blob references). Shapes only, Davimaxx sand palette.
 */
export function HeadsetStage() {
  const m = useMusic();
  const t = m.current;
  const closeBtn = useRef<HTMLButtonElement>(null);
  const levels: Levels = useRef<[number, number, number]>([0, 0, 0]);
  const spectrum: Spectrum = useRef<Uint8Array | null>(null);
  const playingRef = useRef(m.playing);
  playingRef.current = m.playing;

  // The artist's own portrait when we have one (composers' Commons portraits), else the stock face.
  const photo = t?.gender && t.image ? img(t.image) : undefined;
  const portrait = photo ?? (t?.gender ? PORTRAITS[t.gender] : undefined);
  const slow = !!t && (SLOW.test(t.title) || t.genres.some((g) => SLOW.test(g)));
  const auto: Mode = slow ? "dance" : portrait ? "portrait" : t && t.genres.some((g) => CLASSICAL.test(g)) ? "vinyl" : "liquid";
  const modes: Mode[] = portrait ? ["dance", "portrait", "vinyl", "liquid"] : ["dance", "vinyl", "liquid"];
  const [mode, setMode] = useState<Mode>(auto);
  useEffect(() => {
    try {
      const saved = localStorage.getItem(`${MODE_KEY}.${auto}`);
      if (saved === "dance" || saved === "vinyl" || saved === "liquid" || (saved === "portrait" && portrait)) setMode(saved);
    } catch {}
  }, [auto, portrait]);
  const pick = (next: Mode) => {
    setMode(next);
    try {
      localStorage.setItem(`${MODE_KEY}.${auto}`, next);
    } catch {}
  };

  useEffect(() => {
    closeBtn.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && m.closeStage();
    const wake = () => actx?.resume().catch(() => {});
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", wake);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", wake);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Shared analyser loop: bass / mid / high levels (0..1, auto-gained) plus the raw spectrum.
  useEffect(() => {
    const start = performance.now();
    let data: Uint8Array<ArrayBuffer> | null = null;
    const peak = [0.2, 0.15, 0.1];
    const lv: [number, number, number] = [0, 0, 0];
    let raf = 0;
    const band = (d: Uint8Array, a: number, b: number) => {
      let s = 0;
      for (let i = a; i <= b; i++) s += d[i];
      return s / (b - a + 1) / 255;
    };
    const loop = (now: number) => {
      const a = m.audioRef.current;
      let target: [number, number, number] = [0, 0, 0];
      if (a && playingRef.current && now - start > INTRO_MS * 0.8) {
        const an = ensureGraph(a);
        if (an) {
          if (!data) data = new Uint8Array(an.frequencyBinCount);
          an.getByteFrequencyData(data);
          spectrum.current = data;
          const raw = [band(data, 1, 8), band(data, 9, 60), band(data, 61, 200)];
          target = raw.map((r, i) => {
            peak[i] = Math.max(peak[i] * 0.995, r, 0.06);
            return Math.min(1, r / peak[i]);
          }) as [number, number, number];
        } else {
          // No audio data from this host: a soft synthetic pulse keeps the scene alive.
          spectrum.current = null;
          const s = now / 1000;
          const beat = Math.pow(Math.max(0, Math.sin(s * Math.PI * 2 * 1.05)), 6);
          target = [0.3 + 0.55 * beat, 0.4 + 0.25 * Math.sin(s * 1.7) ** 2, 0.25 + 0.2 * Math.sin(s * 5.1) ** 2];
        }
      }
      for (let i = 0; i < 3; i++) lv[i] += (target[i] - lv[i]) * (target[i] > lv[i] ? 0.45 : 0.1);
      levels.current = [lv[0], lv[1], lv[2]];
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!t) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Now playing: ${t.title} by ${t.artistName}`}
      className={`headset-stage fixed inset-0 z-[70] overflow-hidden ${mode === "liquid" ? "is-liquid" : "is-vinyl"}`}
    >
      {mode === "liquid" ? (
        <LiquidScene levels={levels} />
      ) : mode === "dance" ? (
        <PortraitScene levels={levels} src="couple" />
      ) : mode === "portrait" && portrait ? (
        <PortraitScene levels={levels} src={portrait} photo={!!photo} />
      ) : (
        <VinylScene levels={levels} spectrum={spectrum} />
      )}

      <div className="absolute top-5 left-5 z-10">
        <div role="radiogroup" aria-label="Scene" className="liquid flex gap-1 rounded-full p-1 text-xs">
          {modes.map((k) => (
            <button
              key={k}
              role="radio"
              aria-checked={mode === k}
              onClick={() => pick(k)}
              className={`rounded-full px-3 py-1.5 font-medium capitalize transition ${
                mode === k ? "bg-sand-50/90 text-sand-900" : mode !== "liquid" ? "text-sand-100" : "text-sand-900"
              }`}
            >
              {k}
            </button>
          ))}
        </div>
      </div>
      <UpNext light={mode === "liquid"} />
      <div className="absolute top-5 right-5 z-10">
        <button
          ref={closeBtn}
          onClick={m.closeStage}
          className={`btn liquid rounded-full px-4 py-2 text-xs font-medium ${mode !== "liquid" ? "text-sand-50" : "text-sand-900"}`}
        >
          Minimise
        </button>
      </div>
    </div>
  );
}

/** "Up next" queue panel on the right of every Now-playing scene (desktop). */
function UpNext({ light }: { light: boolean }) {
  const m = useMusic();
  const i = m.queue.findIndex((x) => x.id === m.current?.id);
  const next = m.queue.slice(i + 1, i + 6);
  const before = i > 0 ? m.queue.slice(Math.max(0, i - 2), i) : [];
  if (!next.length && !before.length) return null;
  const ink = light ? "text-sand-900" : "text-sand-50";
  const sub = light ? "text-sand-900/60" : "text-sand-300/70";
  return (
    <aside
      aria-label="Up next"
      className={`up-next absolute top-20 right-5 z-10 hidden w-[min(300px,26vw)] rounded-[26px] p-4 lg:block ${light ? "up-next-light" : "up-next-dark"}`}
    >
      <div className="flex items-baseline justify-between px-1">
        <p className={`font-mono text-[10px] tracking-[0.3em] uppercase ${sub}`}>Up next</p>
        <p className={`font-mono text-[10px] ${sub}`}>{next.length} in queue</p>
      </div>
      <ol className="mt-3 space-y-1">
        {next.map((x, k) => (
          <li key={x.id}>
            <button
              onClick={() => m.playList(m.queue, x.id)}
              className={`group flex w-full items-center gap-3 rounded-2xl px-2 py-2 text-left transition ${light ? "hover:bg-sand-900/[0.06]" : "hover:bg-sand-50/[0.06]"}`}
            >
              <span
                className="relative grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-xl"
                style={{ background: `linear-gradient(135deg, ${x.from}, ${x.to})` }}
              >
                <span className={`font-mono text-[10px] text-sand-50/90 transition group-hover:opacity-0`}>{String(k + 1).padStart(2, "0")}</span>
                <svg viewBox="0 0 24 24" className="absolute h-4 w-4 text-sand-50 opacity-0 transition group-hover:opacity-100" fill="currentColor" aria-hidden>
                  <path d="M8.5 5.5v13l10-6.5z" />
                </svg>
              </span>
              <span className="min-w-0 flex-1">
                <span className={`block truncate text-sm ${ink}`}>{x.title}</span>
                <span className={`block truncate text-xs ${sub}`}>{x.artistName}</span>
              </span>
              <span className={`font-mono text-[10px] ${sub}`}>{fmt(x.durationSec)}</span>
            </button>
          </li>
        ))}
        {!next.length && <li className={`px-2 py-2 text-xs ${sub}`}>Last song in the queue.</li>}
      </ol>
      <div className={`mt-3 flex gap-2 border-t pt-3 ${light ? "border-sand-900/10" : "border-sand-50/10"}`}>
        <button onClick={m.prev} className={`btn liquid flex-1 rounded-full px-3 py-1.5 text-xs ${ink}`}>Previous</button>
        <button onClick={m.next} disabled={!next.length} className={`btn liquid flex-1 rounded-full px-3 py-1.5 text-xs disabled:opacity-40 ${ink}`}>Skip</button>
      </div>
    </aside>
  );
}

function PlayButton({ dark }: { dark?: boolean }) {
  const m = useMusic();
  return (
    <button
      onClick={m.toggle}
      aria-label={m.playing ? "Pause" : "Play"}
      className={`btn liquid grid h-14 w-14 place-items-center rounded-full ${dark ? "text-sand-50" : "text-sand-900"}`}
    >
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden>
        <path d={m.playing ? "M7 5h3.5v14H7zm6.5 0H17v14h-3.5z" : "M8.5 5.5v13l10-6.5z"} />
      </svg>
    </button>
  );
}

/* ---------------- Liquid scene (three.js) ---------------- */

function LiquidScene({ levels }: { levels: Levels }) {
  const m = useMusic();
  const t = m.current!;
  const gl = useRef<HTMLCanvasElement>(null);
  const rainCv = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let stop: (() => void) | undefined;
    let dead = false;
    const openedAt = performance.now();
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    Promise.all([import("./headset3d"), import("./rain")])
      .then(([{ mountHeadset }, { mountRain }]) => {
        if (dead || !gl.current || !rainCv.current) return;
        try {
          // Rain samples the 3D frame right after it is rendered, so its drops refract the scene.
          const rain = mountRain(rainCv.current, gl.current, () => levels.current, { reduce, startAt: openedAt });
          const s3 = mountHeadset(gl.current, () => levels.current, { introMs: INTRO_MS, reduce, startAt: openedAt, afterRender: rain.draw });
          stop = () => {
            s3();
            rain.stop();
          };
        } catch {
          setFailed(true);
        }
      })
      .catch(() => setFailed(true));
    return () => {
      dead = true;
      stop?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <canvas ref={gl} aria-hidden className={`absolute inset-0 h-full w-full ${failed ? "hidden" : ""}`} />
      <canvas ref={rainCv} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />
      <div className="hs-caption pointer-events-none absolute inset-x-0 bottom-6 flex flex-col items-center gap-1 px-3 text-center">
        <p className="font-mono text-[10px] tracking-[0.3em] text-sand-800/80 uppercase">Now playing</p>
        <h2 className="font-display max-w-[90vw] truncate text-3xl leading-tight text-sand-900 sm:text-4xl">{t.title}</h2>
        <div className="mt-3 w-full">
          <PlayerBar inline />
        </div>
      </div>
    </>
  );
}

/* ---------------- Portrait scene (particle face) ---------------- */

function PortraitScene({ levels, src, photo = false }: { levels: Levels; src: string; photo?: boolean }) {
  const m = useMusic();
  const t = m.current!;
  const gl = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let stop: (() => void) | undefined;
    let dead = false;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    import("./particles3d")
      .then(({ mountParticles }) => {
        if (dead || !gl.current) return;
        try {
          stop = mountParticles(gl.current, src, () => levels.current, { reduce, photo });
        } catch {
          setFailed(true);
        }
      })
      .catch(() => setFailed(true));
    return () => {
      dead = true;
      stop?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src]);

  return (
    <>
      <canvas ref={gl} aria-hidden className={`absolute inset-0 h-full w-full ${failed ? "hidden" : ""}`} />
      <div className="hs-caption pointer-events-none absolute inset-x-0 bottom-[max(6.5rem,9vh)] flex flex-col items-center gap-1 px-6 text-center md:bottom-[7vh]">
        <p className="font-mono text-[10px] tracking-[0.3em] text-sand-300/80 uppercase">Now playing</p>
        <h2 className="font-display text-4xl leading-tight text-sand-50 [text-shadow:0_2px_24px_rgb(0_0_0/0.8)] sm:text-5xl">{t.title}</h2>
        <p className="text-sm text-sand-200">{t.artistName}</p>
        <div className="pointer-events-auto mt-3">
          <PlayButton dark />
        </div>
      </div>
    </>
  );
}

/* ---------------- Vinyl scene (classical) ---------------- */

function VinylScene({ levels, spectrum }: { levels: Levels; spectrum: Spectrum }) {
  const m = useMusic();
  const t = m.current!;
  const gl = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const wave = useRef<HTMLCanvasElement>(null);
  const pos = useRef({ p: 0, d: 0 });
  pos.current = { p: m.position, d: m.duration || t.durationSec };
  const playingRef = useRef(m.playing);
  playingRef.current = m.playing;

  // 3D turntable
  useEffect(() => {
    const c = gl.current;
    if (!c) return;
    let dispose: (() => void) | undefined;
    let dead = false;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const probe = document.createElement("span");
    probe.className = "font-display";
    document.body.appendChild(probe);
    const displayFont = getComputedStyle(probe).fontFamily || "serif";
    probe.remove();
    import("./turntable3d")
      .then(({ mountTurntable }) => {
        if (dead) return;
        try {
          dispose = mountTurntable(
            c,
            () => levels.current,
            () => ({ playing: playingRef.current, progress: pos.current.d > 0 ? pos.current.p / pos.current.d : 0 }),
            { title: t.title, artist: t.artistName, album: t.albumTitle, from: t.from, to: t.to },
            { reduce, displayFont, onReady: () => setReady(true) },
          );
        } catch (e) {
          console.error("Turntable failed", e);
        }
      })
      .catch(() => {});
    return () => {
      dead = true;
      dispose?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t.id]);

  useEffect(() => {
    const c = wave.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    let w = 0;
    let h = 0;
    const fit = () => {
      w = c.clientWidth;
      h = c.clientHeight;
      c.width = w * dpr;
      c.height = h * dpr;
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(c);

    const start = performance.now();
    let raf = 0;
    let env: Float32Array | null = null;

    const draw = (now: number) => {
      const [bass, mid, high] = levels.current;

      // Line wave
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const n = Math.max(60, Math.min(160, Math.round(w / 7)));
      if (!env || env.length !== n) env = new Float32Array(n);
      const gap = w / n;
      const mid0 = h * 0.5;
      const s = reduce ? 2 : (now - start) / 1000;
      const spec = spectrum.current;
      const { p, d } = pos.current;
      const prog = d > 0 ? Math.min(1, p / d) : 0;
      for (let i = 0; i < n; i++) {
        const x = i / (n - 1);
        // Travelling swell (the "wave" shape of the reference), then the live spectrum on top.
        const swell =
          0.5 * Math.pow(Math.sin(Math.PI * x), 1.4) * (0.55 + 0.45 * Math.sin(x * 5.2 - s * 1.3)) +
          0.18 * Math.sin(x * 13 + s * 2.1) * Math.sin(x * 3 - s * 0.7);
        let sp = 0;
        if (spec) {
          // Mirror the low half of the spectrum around the centre so it reads as one wave.
          const k = Math.abs(x - 0.5) * 2;
          sp = spec[Math.min(spec.length - 1, 2 + Math.floor(k * 150))] / 255;
        }
        const target = Math.max(0.03, Math.abs(swell) * (0.35 + mid * 0.9) + sp * 0.55 + bass * 0.12 * Math.sin(Math.PI * x));
        env[i] += (target - env[i]) * 0.25;
        const amp = Math.min(0.48, env[i] * 0.48) * h;
        const xx = i * gap + gap / 2;
        const played = x <= prog;
        const g = ctx.createLinearGradient(0, mid0 - amp, 0, mid0 + amp);
        const a = played ? 0.95 : 0.4 + high * 0.25;
        g.addColorStop(0, `rgba(205,182,158,0)`);
        g.addColorStop(0.5, played ? `rgba(244,235,225,${a})` : `rgba(186,176,167,${a})`);
        g.addColorStop(1, `rgba(205,182,158,0)`);
        ctx.fillStyle = g;
        ctx.fillRect(xx - 0.6, mid0 - amp, 1.2, amp * 2);
      }
      // Playhead
      const px = prog * w;
      ctx.fillStyle = "rgba(205,182,158,0.95)";
      ctx.fillRect(px - 0.75, 0, 1.5, h);
      ctx.beginPath();
      ctx.arc(px, mid0, 4 + bass * 3, 0, Math.PI * 2);
      ctx.shadowColor = "rgba(244,235,225,0.9)";
      ctx.shadowBlur = 10 + bass * 18;
      ctx.fill();
      ctx.shadowBlur = 0;

      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const d = m.duration || t.durationSec;
  const prog = d > 0 ? Math.min(1, m.position / d) : 0;
  const seg = Math.min(4, Math.floor(prog * 5));

  return (
    <div className="absolute inset-0 overflow-hidden">
      <canvas ref={gl} aria-hidden className={`absolute inset-0 h-full w-full transition-opacity duration-1000 ${ready ? "opacity-100" : "opacity-0"}`} />
      <p aria-hidden className="vinyl-side absolute top-1/2 left-3 hidden font-mono text-[10px] tracking-[0.5em] text-sand-300/50 uppercase md:block">
        Davimaxx music
      </p>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center px-3 pb-4 sm:pb-6">
        <section className="vinyl-panel pointer-events-auto relative w-[min(94vw,880px)] rounded-[28px] px-5 pt-10 pb-5 sm:px-8">
          <header className="absolute inset-x-5 top-4 hidden sm:flex items-start justify-between font-mono text-[10px] tracking-[0.25em] text-sand-300/70 uppercase sm:inset-x-8">
            <span>Classical room</span>
            <span>
              {fmt(m.position)} / {fmt(d)}
            </span>
          </header>
          <div className="mb-2 flex items-center gap-2 text-xs text-sand-300/80">
            <span className="h-2.5 w-2.5 rounded-full bg-[#cdb69e] shadow-[0_0_12px_#cdb69e]" />
            <span className="truncate">
              {t.albumTitle} · {t.artistName}
            </span>
          </div>
          <canvas
            ref={wave}
            aria-hidden
            className="h-[clamp(70px,12vh,120px)] w-full cursor-pointer"
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              m.seek(((e.clientX - r.left) / r.width) * d);
            }}
          />
          <div className="mt-5 grid grid-cols-[1fr_auto] items-end gap-4 sm:grid-cols-[1fr_auto_1fr]">
            <div className="min-w-0">
              <p className="font-mono text-[10px] tracking-[0.3em] text-sand-300/70 uppercase">Now playing</p>
              <h2 className="font-display mt-1 truncate text-3xl leading-tight text-sand-50 sm:text-4xl">{t.title}</h2>
              <div className="mt-3 flex gap-1.5" aria-hidden>
                {[0, 1, 2, 3, 4].map((i) => (
                  <span key={i} className={`h-1 w-8 rounded-full ${i <= seg ? "bg-[#cdb69e]" : "bg-sand-50/15"}`} />
                ))}
              </div>
            </div>
            <PlayButton dark />
            <div className="col-span-2 sm:col-span-1 sm:text-right">
              <p className="font-mono text-[10px] tracking-[0.3em] text-sand-300/70 uppercase">Artist</p>
              <p className="mt-1 text-sm text-sand-100">{t.artistName}</p>
              <div className="mt-3 h-[3px] w-full overflow-hidden rounded-full bg-sand-50/15 sm:ml-auto sm:w-40">
                <div className="h-full bg-[#cdb69e]" style={{ width: `${prog * 100}%` }} />
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
