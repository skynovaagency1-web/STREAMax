"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { relay } from "@/lib/img";
import { DEFAULT_MIX, fmt, renderMix, toWav, wireMix, type MixSettings } from "@/lib/karaoke";
import { cutOut, loadImage } from "@/lib/cutout";
import { putDraft } from "@/lib/draftStore";
import { KaraokeStage } from "./KaraokeStage";

export interface BackingTrack {
  id: string;
  title: string;
  artist: string;
  durationSec: number;
  src: string;
}

type Phase = "setup" | "countdown" | "recording" | "review";
type Backing = { kind: "track"; track: BackingTrack } | { kind: "file"; file: File } | { kind: "none" };

const LYRICS_KEY = "davimax.karaoke.lyrics";
const NAME_KEY = "davimax.karaoke.name";

/**
 * Karaoke booth: pick a backing track (free catalogue, your own beat, or none), paste your
 * lyrics, sing into the mic, then rebalance, add reverb, download, or send the take to
 * Artist Studio. Everything runs in the browser; nothing is uploaded until the singer chooses.
 */
export function KaraokeBooth({ tracks }: { tracks: BackingTrack[] }) {
  const router = useRouter();
  const [backing, setBacking] = useState<Backing>(tracks[0] ? { kind: "track", track: tracks[0] } : { kind: "none" });
  const [lyrics, setLyrics] = useState("");
  const [name, setName] = useState("");
  const [phase, setPhase] = useState<Phase>("setup");
  const [count, setCount] = useState(3);
  const [elapsed, setElapsed] = useState(0);
  const [line, setLine] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [mix, setMix] = useState<MixSettings>(DEFAULT_MIX);
  const [playing, setPlaying] = useState(false);
  const [cutout, setCutout] = useState<HTMLCanvasElement | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);

  const ctxRef = useRef<AudioContext | null>(null);
  const musicBuf = useRef<AudioBuffer | null>(null);
  const voiceBuf = useRef<AudioBuffer | null>(null);
  const micRef = useRef<MediaStream | null>(null);
  const recRef = useRef<MediaRecorder | null>(null);
  const liveSrc = useRef<AudioBufferSourceNode[]>([]);
  const level = useRef(0);
  const startAt = useRef(0);
  const stageCanvas = useRef<HTMLCanvasElement | null>(null);
  const phaseRef = useRef<Phase>("setup");

  const lines = lyrics.split("\n").map((l) => l.trim()).filter(Boolean);
  const duration =
    backing.kind === "track" ? backing.track.durationSec : musicBuf.current?.duration ?? 0;

  useEffect(() => {
    setLyrics(localStorage.getItem(LYRICS_KEY) ?? "");
    setName(localStorage.getItem(NAME_KEY) ?? "");
    return () => {
      stopAll();
      micRef.current?.getTracks().forEach((t) => t.stop());
      ctxRef.current?.close().catch(() => {});
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => localStorage.setItem(LYRICS_KEY, lyrics), [lyrics]);
  useEffect(() => localStorage.setItem(NAME_KEY, name), [name]);

  function ctx() {
    ctxRef.current ??= new AudioContext({ latencyHint: "interactive" });
    if (ctxRef.current.state === "suspended") ctxRef.current.resume();
    return ctxRef.current;
  }

  function stopAll() {
    liveSrc.current.forEach((s) => {
      try {
        s.stop();
      } catch {}
    });
    liveSrc.current = [];
    setPlaying(false);
  }

  async function loadBacking() {
    const c = ctx();
    if (backing.kind === "none") return (musicBuf.current = null);
    const data =
      backing.kind === "file"
        ? await backing.file.arrayBuffer()
        : await fetch(relay(backing.track.src)!).then((r) => {
            if (!r.ok) throw new Error("track");
            return r.arrayBuffer();
          });
    musicBuf.current = await c.decodeAudioData(data);
  }

  async function start() {
    setError(null);
    try {
      setBusy("Getting the microphone ready…");
      micRef.current ??= await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
      setBusy("Loading the backing track…");
      await loadBacking();
    } catch (e) {
      setBusy(null);
      setError(
        e instanceof DOMException && e.name === "NotAllowedError"
          ? "Microphone access was blocked. Allow it in your browser's address bar and try again."
          : (e as Error).message === "track"
            ? "This backing track could not be loaded. Try another one or upload your own beat."
            : "Could not start recording on this device.",
      );
      return;
    }
    setBusy(null);
    const c = ctx();
    // Live level meter for the stage.
    const an = c.createAnalyser();
    an.fftSize = 512;
    c.createMediaStreamSource(micRef.current!).connect(an);
    const buf = new Float32Array(an.fftSize);
    const meter = () => {
      an.getFloatTimeDomainData(buf);
      let sum = 0;
      for (const v of buf) sum += v * v;
      level.current = Math.min(1, Math.sqrt(sum / buf.length) * 6);
      if (recRef.current?.state === "recording" || phaseRef.current === "countdown") requestAnimationFrame(meter);
      else level.current = 0;
    };

    setPhase("countdown");
    phaseRef.current = "countdown";
    window.scrollTo({ top: 0, behavior: "smooth" });
    meter();
    for (let n = 3; n > 0; n--) {
      setCount(n);
      await new Promise((r) => setTimeout(r, 800));
    }

    const chunks: Blob[] = [];
    const rec = new MediaRecorder(micRef.current!);
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    rec.onstop = async () => {
      stopAll();
      setBusy("Preparing your take…");
      try {
        const blob = new Blob(chunks, { type: rec.mimeType });
        voiceBuf.current = await ctx().decodeAudioData(await blob.arrayBuffer());
        // Default latency fix: what the browser reports for output, plus a typical input delay.
        const lat = (ctx().outputLatency || 0) + (ctx().baseLatency || 0) + 0.04;
        setMix((m) => ({ ...m, sync: Math.round(Math.min(0.4, lat) * 100) / 100 }));
        setPhase("review");
        phaseRef.current = "review";
        window.scrollTo({ top: 0, behavior: "smooth" });
      } catch {
        setError("The recording could not be read. Please try again.");
        setPhase("setup");
        phaseRef.current = "setup";
      }
      setBusy(null);
    };
    recRef.current = rec;
    rec.start();
    if (musicBuf.current) {
      const s = c.createBufferSource();
      s.buffer = musicBuf.current;
      s.connect(c.destination);
      s.start();
      s.onended = () => rec.state === "recording" && rec.stop();
      liveSrc.current = [s];
    }
    startAt.current = performance.now();
    setLine(0);
    setPhase("recording");
    phaseRef.current = "recording";
    meter();
  }
  // Timer + auto-advancing lyrics while recording.
  useEffect(() => {
    if (phase !== "recording") return;
    const id = setInterval(() => {
      const t = (performance.now() - startAt.current) / 1000;
      setElapsed(t);
      if (duration && lines.length) setLine((l) => Math.max(l, Math.min(lines.length - 1, Math.floor((t / duration) * lines.length))));
    }, 200);
    return () => clearInterval(id);
  }, [phase, duration, lines.length]);

  function stop() {
    if (recRef.current?.state === "recording") recRef.current.stop();
  }

  function preview() {
    if (playing) return stopAll();
    if (!voiceBuf.current) return;
    const c = ctx();
    liveSrc.current = wireMix(c, c.destination, voiceBuf.current, musicBuf.current, mix, c.currentTime + 0.05);
    liveSrc.current[0].onended = () => setPlaying(false);
    setPlaying(true);
  }
  useEffect(() => {
    if (playing) {
      stopAll();
    }
    // Restarting on every slider move would stutter; the singer presses play again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mix]);

  async function exportWav() {
    if (!voiceBuf.current) return null;
    setBusy("Mixing…");
    const out = await renderMix(voiceBuf.current, musicBuf.current, mix);
    setBusy(null);
    return toWav(out);
  }

  const songTitle = backing.kind === "track" ? `${backing.track.title} (karaoke)` : "My karaoke take";
  const fileName = `${(name || "davimax").replace(/[^\w-]+/g, "-")}-karaoke.wav`;

  async function download() {
    const wav = await exportWav();
    if (!wav) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(wav);
    a.download = fileName;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  async function sendToStudio() {
    const wav = await exportWav();
    if (!wav) return;
    const cover = await new Promise<Blob | null>((r) => stageCanvas.current?.toBlob(r, "image/jpeg", 0.9) ?? r(null));
    await putDraft("karaoke", { blob: wav, name: fileName, title: songTitle, cover: cover ?? undefined });
    router.push("/music/studio?draft=karaoke#upload");
  }

  async function onPhoto(file: File | undefined) {
    if (!file) return;
    setPhotoBusy(true);
    setError(null);
    try {
      setCutout(await cutOut(await loadImage(file)));
    } catch (e) {
      console.error("Cut-out failed", e);
      setError("We couldn't find a person in that photo. Try a photo where you're clearly visible.");
    }
    setPhotoBusy(false);
  }

  // The karaoke host can load a song into the booth ("Sing it").
  useEffect(() => {
    const pick = (e: Event) => {
      const id = (e as CustomEvent<{ id: string }>).detail?.id;
      const t = tracks.find((x) => x.id === id);
      if (t && phaseRef.current === "setup") setBacking({ kind: "track", track: t });
    };
    window.addEventListener("davimax:karaoke-pick", pick);
    return () => window.removeEventListener("davimax:karaoke-pick", pick);
  }, [tracks]);

  const pill = "liquid-press rounded-full px-4 py-2 text-sm transition";

  return (
    <div id="booth" className="mx-auto grid max-w-[1300px] scroll-mt-24 grid-cols-[minmax(0,1fr)] gap-6 px-4 pt-4 pb-28 sm:px-8 lg:grid-cols-[minmax(0,1fr)_420px]">
      {/* Stage */}
      <section className="glass relative overflow-hidden rounded-[32px] lg:sticky lg:top-24 lg:self-start">
        <div className="aspect-[4/5] sm:aspect-[16/11]">
          <KaraokeStage cutout={cutout} level={level} name={phase === "recording" || phase === "countdown" ? "" : name} canvasRef={stageCanvas} />
        </div>

        {/* Lyrics overlay */}
        {(phase === "recording" || phase === "countdown") && (
          <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-col items-center px-6 pt-8 text-center">
            {phase === "countdown" ? (
              <span className="font-display text-8xl text-sand-50 drop-shadow">{count}</span>
            ) : lines.length ? (
              <div className="space-y-2">
                <p className="font-display text-3xl text-sand-50 drop-shadow sm:text-4xl">{lines[line]}</p>
                {lines[line + 1] && <p className="text-lg text-sand-100/70">{lines[line + 1]}</p>}
              </div>
            ) : null}
          </div>
        )}
        {phase === "recording" && (
          <div className="absolute inset-x-0 bottom-0 flex items-center gap-3 bg-gradient-to-t from-black/60 to-transparent px-6 pt-10 pb-5">
            <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-red-400" />
            <span className="font-mono text-xs text-sand-50">REC {fmt(elapsed)}{duration ? ` / ${fmt(duration)}` : ""}</span>
            {lines.length > 1 && (
              <button onClick={() => setLine((l) => Math.min(lines.length - 1, l + 1))} className={`${pill} glass pointer-events-auto ml-auto`}>
                Next line
              </button>
            )}
            <button onClick={stop} className={`${pill} liquid pointer-events-auto ${lines.length > 1 ? "" : "ml-auto"}`}>
              Stop
            </button>
          </div>
        )}
      </section>

      {/* Controls */}
      <aside className="min-w-0 space-y-4">
        <header className="px-1">
          <p className="font-mono text-[10px] tracking-[0.25em] text-mist uppercase">Davimax Music</p>
          <h1 className="font-display text-4xl leading-tight">Karaoke booth</h1>
          <p className="mt-1 text-sm text-mist">Sing, listen back, and if you like it, send it to Artist Studio. Use headphones so the music doesn&apos;t leak into your mic.</p>
        </header>

        {error && <p className="rounded-2xl bg-red-500/15 px-4 py-3 text-sm text-red-100">{error}</p>}
        {busy && <p className="rounded-2xl bg-white/5 px-4 py-3 text-sm text-mist">{busy}</p>}

        {phase === "review" ? (
          <section className="glass space-y-4 rounded-[28px] p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl">Your take</h2>
              <span className="font-mono text-xs text-mist">{voiceBuf.current ? fmt(voiceBuf.current.duration) : ""}</span>
            </div>
            <button onClick={preview} className={`${pill} liquid w-full py-3`}>
              {playing ? "Stop" : "Play my take"}
            </button>
            {(
              [
                ["voice", "Voice", 0, 1.5, 0.01],
                ["music", "Music", 0, 1.5, 0.01],
                ["reverb", "Reverb", 0, 1, 0.01],
                ["sync", "Sync (move voice earlier)", 0, 0.5, 0.01],
              ] as const
            ).map(([k, label, min, max, step]) => (
              <label key={k} className="block text-sm">
                <span className="flex justify-between">
                  {label}
                  <span className="font-mono text-xs text-mist">{k === "sync" ? `${Math.round(mix[k] * 1000)} ms` : `${Math.round(mix[k] * 100)}%`}</span>
                </span>
                <input
                  type="range"
                  min={min}
                  max={max}
                  step={step}
                  value={mix[k]}
                  disabled={k === "music" && !musicBuf.current}
                  onChange={(e) => setMix((m) => ({ ...m, [k]: Number(e.target.value) }))}
                  className="mt-1 w-full accent-[#cdb69e]"
                />
              </label>
            ))}
            <div className="grid grid-cols-2 gap-2">
              <button onClick={download} className={`${pill} glass`}>Download WAV</button>
              <button onClick={() => { stopAll(); setPhase("setup"); phaseRef.current = "setup"; }} className={`${pill} glass`}>Sing again</button>
            </div>
            <button onClick={sendToStudio} className={`${pill} shine-link w-full justify-center py-3`}>
              <span>Send to Artist Studio</span>
            </button>
            <p className="text-xs text-mist">Your take stays on this device until you publish it from Artist Studio.</p>
          </section>
        ) : (
          <>
            <section className="glass rounded-[28px] p-5">
              <h2 className="font-mono text-[10px] tracking-[0.25em] text-mist uppercase">1 · Your stage</h2>
              <div className="mt-3 grid grid-cols-[1fr_auto] gap-2">
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your stage name" maxLength={40} className="rounded-2xl bg-white/5 px-4 py-2.5 text-sm outline-none ring-1 ring-white/10 focus:ring-white/30" />
                <label className={`${pill} glass cursor-pointer`}>
                  {photoBusy ? "Cutting out…" : cutout ? "Change photo" : "Add photo"}
                  <input type="file" accept="image/*" capture="user" className="sr-only" onChange={(e) => onPhoto(e.target.files?.[0])} disabled={photoBusy} />
                </label>
              </div>
              <p className="mt-2 text-xs text-mist">Your photo is cut out on your device and never uploaded unless you publish.</p>
            </section>

            <section className="glass rounded-[28px] p-5">
              <h2 className="font-mono text-[10px] tracking-[0.25em] text-mist uppercase">2 · Backing track</h2>
              <ul className="no-scrollbar mt-3 max-h-56 space-y-1 overflow-y-auto">
                {tracks.map((t) => {
                  const on = backing.kind === "track" && backing.track.id === t.id;
                  return (
                    <li key={t.id}>
                      <button onClick={() => setBacking({ kind: "track", track: t })} className={`flex w-full items-center gap-3 rounded-2xl px-3 py-2 text-left text-sm transition ${on ? "liquid" : "hover:bg-white/5"}`}>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate">{t.title}</span>
                          <span className="block truncate text-xs text-mist">{t.artist}</span>
                        </span>
                        <span className="font-mono text-[10px] text-mist">{fmt(t.durationSec)}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              <div className="mt-3 flex flex-wrap gap-2">
                <label className={`${pill} cursor-pointer ${backing.kind === "file" ? "liquid" : "glass"}`}>
                  {backing.kind === "file" ? backing.file.name.slice(0, 24) : "Use my own beat"}
                  <input type="file" accept="audio/*" className="sr-only" onChange={(e) => e.target.files?.[0] && setBacking({ kind: "file", file: e.target.files[0] })} />
                </label>
                <button onClick={() => setBacking({ kind: "none" })} className={`${pill} ${backing.kind === "none" ? "liquid" : "glass"}`}>
                  No music
                </button>
              </div>
              <p className="mt-2 text-xs text-mist">Catalogue tracks are public-domain or CC0. Only upload beats you own or are licensed to use.</p>
            </section>

            <section className="glass rounded-[28px] p-5">
              <h2 className="font-mono text-[10px] tracking-[0.25em] text-mist uppercase">3 · Lyrics (optional)</h2>
              <textarea
                value={lyrics}
                onChange={(e) => setLyrics(e.target.value)}
                rows={5}
                placeholder={"Paste or write your lyrics,\none line per line of the song."}
                className="mt-3 w-full resize-none rounded-2xl bg-white/5 px-4 py-3 text-sm outline-none ring-1 ring-white/10 focus:ring-white/30"
              />
            </section>

            <button
              onClick={start}
              disabled={phase !== "setup" || Boolean(busy)}
              className="liquid liquid-press flex w-full items-center justify-center gap-3 rounded-full py-4 text-base font-medium disabled:opacity-60"
            >
              <span className="h-3 w-3 rounded-full bg-red-400" />
              {phase === "setup" ? "Start singing" : "Recording…"}
            </button>
          </>
        )}
      </aside>
    </div>
  );
}
