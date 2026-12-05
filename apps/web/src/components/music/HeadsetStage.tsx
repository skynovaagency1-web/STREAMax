"use client";

import { useEffect, useRef } from "react";
import { useMusic } from "./MusicProvider";

/** Length of the headset intro (slide in + 360° turn). The track fades in when it ends. */
export const INTRO_MS = 1900;

// One audio graph per page: an <audio> element can only be wired to Web Audio once.
let actx: AudioContext | null = null;
let analyser: AnalyserNode | null = null;
let source: MediaElementAudioSourceNode | null = null;

/** Fetch the three.js headset ahead of time so the intro starts on the click. */
export function preloadHeadset() {
  import("./headset3d").catch(() => {});
}

export function audioGraphReady() {
  return source !== null;
}

/** Wire the player to an analyser, only once the track has loaded with CORS (else Web Audio would mute it). */
function ensureGraph(a: HTMLAudioElement) {
  if (analyser) return analyser;
  if (a.getAttribute("crossorigin") === null || a.readyState < 2) return null;
  try {
    actx = new AudioContext();
    source = actx.createMediaElementSource(a);
    analyser = actx.createAnalyser();
    analyser.fftSize = 1024;
    analyser.smoothingTimeConstant = 0.72;
    source.connect(analyser);
    analyser.connect(actx.destination);
    actx.resume().catch(() => {});
  } catch {
    analyser = null;
  }
  return analyser;
}

const RINGS = 9;

/**
 * "Now playing" stage: a three.js headset slides in, turns 360°, then floats while concentric
 * embossed rings pulse with the bass. Layout ideas from the user's references
 * (sand 3D room with a floating headset; red concentric rings), recoloured to Davimax sand.
 * The wobbling glow rim is adapted from 21st.dev "Glow Ring" (Caliper UI), driven by audio instead of the pointer.
 */
export function HeadsetStage() {
  const m = useMusic();
  const t = m.current;
  const root = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const gl = useRef<HTMLCanvasElement>(null);
  const bassRef = useRef(0);
  const playingRef = useRef(m.playing);
  playingRef.current = m.playing;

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

  // three.js headset, loaded only when the stage opens.
  useEffect(() => {
    let stop: (() => void) | undefined;
    let dead = false;
    const openedAt = performance.now();
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    import("./headset3d")
      .then(({ mountHeadset }) => {
        if (dead || !gl.current) return;
        stop = mountHeadset(gl.current, () => bassRef.current, { introMs: INTRO_MS, reduce, startAt: openedAt });
      })
      .catch(() => {});
    return () => {
      dead = true;
      stop?.();
    };
  }, []);

  useEffect(() => {
    const el = root.current;
    const c = cv.current;
    if (!el || !c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    let w = 0;
    let h = 0;
    const fit = () => {
      w = el.clientWidth;
      h = el.clientHeight;
      c.width = w * dpr;
      c.height = h * dpr;
    };
    fit();
    window.addEventListener("resize", fit);

    const start = performance.now();
    const hist = new Array<number>(64).fill(0);
    let data: Uint8Array<ArrayBuffer> | null = null;
    let peak = 0.2;
    let lv = 0;
    let raf = 0;

    const level = (now: number) => {
      const a = m.audioRef.current;
      if (!a || !playingRef.current || now - start < INTRO_MS) return 0;
      const an = ensureGraph(a);
      if (an) {
        if (!data) data = new Uint8Array(an.frequencyBinCount);
        an.getByteFrequencyData(data);
        let bass = 0;
        for (let i = 1; i <= 10; i++) bass += data[i];
        let mid = 0;
        for (let i = 11; i <= 60; i++) mid += data[i];
        const raw = (0.7 * bass) / 10 / 255 + (0.3 * mid) / 50 / 255;
        peak = Math.max(peak * 0.996, raw, 0.12);
        return Math.min(1, raw / peak);
      }
      // No audio data available from this host: a soft synthetic pulse keeps the stage alive.
      const s = now / 1000;
      return 0.35 + 0.45 * Math.pow(Math.max(0, Math.sin(s * Math.PI * 2 * 1.1)), 6) + 0.1 * Math.sin(s * 7.3);
    };

    const draw = (now: number) => {
      const target = level(now);
      lv += (target - lv) * (target > lv ? 0.45 : 0.12);
      hist.unshift(lv);
      hist.pop();
      bassRef.current = lv;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const cx = w / 2;
      const cy = h * 0.4;
      const unit = Math.min(w, h * 1.1);
      const r0 = unit * 0.11;
      const step = unit * 0.052;
      const amp = reduce ? 0.02 : 0.07;

      // Embossed concentric rings, outermost first; the beat ripples outward through `hist`.
      for (let i = RINGS - 1; i >= 0; i--) {
        const k = i / (RINGS - 1);
        const beat = hist[Math.min(hist.length - 1, i * 3)];
        const R = (r0 + i * step) * (1 + beat * amp * (1 - k * 0.5));
        const g = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R);
        const light = 150 - (1 - k) * 60 + beat * 18;
        g.addColorStop(0, `rgb(${light + 40} ${light + 26} ${light + 10})`);
        g.addColorStop(1, `rgb(${light - 8} ${light - 22} ${light - 36})`);
        ctx.save();
        ctx.shadowColor = "rgba(34,27,23,0.38)";
        ctx.shadowBlur = 22;
        ctx.shadowOffsetY = 6;
        ctx.beginPath();
        ctx.arc(cx, cy, R, 0, Math.PI * 2);
        ctx.fillStyle = g;
        ctx.fill();
        ctx.restore();
        // Raised lip catching the light.
        ctx.beginPath();
        ctx.arc(cx, cy, R - 0.8, Math.PI * 0.95, Math.PI * 1.85);
        ctx.strokeStyle = `rgba(244,235,225,${0.22 + beat * 0.3})`;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }

      // Glow rim that wobbles with the music.
      const t2 = reduce ? 3 : now / 1000;
      const R = r0 + step * 4.4;
      for (let layer = 0; layer < 3; layer++) {
        ctx.beginPath();
        for (let i = 0; i <= 180; i++) {
          const a = (i / 180) * Math.PI * 2;
          const wv = Math.sin(a * 3 + t2 * (0.9 + layer * 0.3) + layer) * 0.5 + Math.sin(a * 5 - t2 * (1.3 + layer * 0.2)) * 0.3;
          const r = R * (1 + wv * 0.05 * lv) + layer * 2.5 + lv * step * 0.6;
          const x = cx + Math.cos(a) * r;
          const y = cy + Math.sin(a) * r;
          if (i) ctx.lineTo(x, y);
          else ctx.moveTo(x, y);
        }
        ctx.closePath();
        const cg = ctx.createConicGradient(t2 * 0.4 + layer, cx, cy);
        ["244,235,225", "205,182,158", "138,119,101", "244,235,225"].forEach((c3, n) => cg.addColorStop(n / 3, `rgba(${c3},${0.35 + lv * 0.55})`));
        ctx.strokeStyle = cg;
        ctx.lineWidth = layer === 0 ? 2.5 : 1.2;
        ctx.shadowColor = "rgba(244,235,225,0.8)";
        ctx.shadowBlur = unit * (0.01 + lv * 0.04);
        ctx.stroke();
        ctx.shadowBlur = 0;
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", fit);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!t) return null;
  return (
    <div
      ref={root}
      role="dialog"
      aria-modal="true"
      aria-label={`Now playing: ${t.title} by ${t.artistName}`}
      className="headset-stage fixed inset-0 z-[70] overflow-hidden"
      onClick={(e) => e.target === e.currentTarget && m.closeStage()}
    >
      <canvas ref={cv} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />

      <canvas
        ref={gl}
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-[40%] mx-auto h-[min(80vw,460px)] w-[min(96vw,620px)] -translate-y-1/2 [filter:drop-shadow(0_36px_32px_rgb(34_27_23/0.45))]"
      />

      <div className="hs-caption absolute inset-x-0 bottom-[max(8rem,11vh)] flex flex-col items-center gap-1 px-6 text-center md:bottom-[9vh]">
        <p className="font-mono text-[10px] tracking-[0.3em] text-sand-100/80 uppercase">Now playing</p>
        <h2 className="font-display text-4xl leading-tight text-sand-50 sm:text-5xl">{t.title}</h2>
        <p className="text-sm text-sand-100/85">{t.artistName}</p>
        <div className="mt-4 flex items-center gap-3">
          <button
            onClick={m.toggle}
            aria-label={m.playing ? "Pause" : "Play"}
            className="btn liquid grid h-14 w-14 place-items-center rounded-full text-sand-50"
          >
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden>
              <path d={m.playing ? "M7 5h3.5v14H7zm6.5 0H17v14h-3.5z" : "M8.5 5.5v13l10-6.5z"} />
            </svg>
          </button>
        </div>
      </div>

      <div className="absolute top-5 right-5">
        <button ref={closeBtn} onClick={m.closeStage} className="btn liquid rounded-full px-4 py-2 text-xs font-medium text-sand-50">
          Minimise
        </button>
      </div>
    </div>
  );
}
