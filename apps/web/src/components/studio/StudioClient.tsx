"use client";

import { useEffect, useState } from "react";
import { UploadForm } from "../UploadForm";

/*
 * Interactive parts of the shared Creator Studio: the "+ New release" two-step wizard,
 * cross-links between films and music, and the Sync & Licensing toggles.
 * Choices are kept in this browser until Supabase is connected.
 */

const FILM_ICON = "M3 6h18v12H3zM8 21h8";
const MUSIC_ICON = "M9 18V5l11-2v13M9 18a3 3 0 1 1-3-3 3 3 0 0 1 3 3zm11-2a3 3 0 1 1-3-3 3 3 0 0 1 3 3z";

export function Glyph({ d, className = "h-5 w-5" }: { d: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}

/** "+ New release": step 1 asks what is being published, step 2 is the matching form. */
export function NewReleaseButton({ mode, label = "New release", soundtracks, films }: { mode: "tv" | "music"; label?: string; soundtracks: string[]; films: string[] }) {
  const [open, setOpen] = useState(false);
  const [pick, setPick] = useState<"film" | "track" | null>(null);

  // Opened from a link (#new-release / #upload), or with a karaoke take waiting (?draft=karaoke).
  useEffect(() => {
    const check = () => {
      if (new URLSearchParams(location.search).get("draft") === "karaoke") {
        setPick("track");
        setOpen(true);
      } else if (location.hash === "#new-release" || location.hash === "#upload") setOpen(true);
    };
    check();
    window.addEventListener("hashchange", check);
    return () => window.removeEventListener("hashchange", check);
  }, []);
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const esc = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", esc);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", esc);
    };
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  function close() {
    setOpen(false);
    setPick(null);
    if (location.hash === "#new-release" || location.hash === "#upload" || location.search.includes("draft=")) history.replaceState(null, "", location.pathname + location.search.replace(/[?&]draft=karaoke/, ""));
  }

  const card = (id: "film" | "track", title: string, files: string, lines: string[], icon: string) => (
    <button
      onClick={() => setPick(id)}
      className={`glass group rounded-[24px] p-5 text-left transition hover:-translate-y-0.5 hover:ring-1 hover:ring-[#cdb69e]/50 ${(mode === "tv") === (id === "film") ? "ring-1 ring-white/20" : ""}`}
    >
      <span className="grid h-12 w-12 place-items-center rounded-full bg-[#e3d3c1] text-[#221b17]"><Glyph d={icon} /></span>
      <p className="font-display mt-4 text-2xl font-semibold">{title}</p>
      <p className="mt-1 font-mono text-[11px] text-mist">{files}</p>
      <ul className="mt-3 space-y-1 text-sm text-mist">
        {lines.map((l) => <li key={l}>· {l}</li>)}
      </ul>
      <span className="mt-4 inline-block text-sm font-semibold underline-offset-4 group-hover:underline">Choose →</span>
    </button>
  );

  return (
    <>
      <button onClick={() => setOpen(true)} className="btn brand-gradient inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-on-accent">
        <Glyph d="M12 5v14M5 12h14" className="h-4 w-4" />
        {label}
      </button>
      {open && (
        <div role="dialog" aria-modal="true" aria-label="New release" className="fixed inset-0 z-[70] grid place-items-start overflow-y-auto bg-black/70 p-4 backdrop-blur-sm sm:place-items-center sm:p-8" onClick={(e) => e.target === e.currentTarget && close()}>
          <div className="relative w-full max-w-3xl rounded-[28px] bg-[#1a1511]/95 p-5 text-[#f2e6d8] ring-1 ring-white/15 sm:p-8">
            <button onClick={close} aria-label="Close" className="absolute top-4 right-4 grid h-9 w-9 place-items-center rounded-full text-mist ring-1 ring-white/15 hover:text-white">
              <Glyph d="M6 6l12 12M18 6L6 18" className="h-4 w-4" />
            </button>
            <p className="font-mono text-[10px] tracking-[0.25em] text-mist uppercase">New release · Step {pick ? 2 : 1} of 2</p>
            <h2 className="font-display mt-1 text-3xl font-semibold">{pick ? (pick === "film" ? "Your film or series" : "Your music release") : "What are you publishing?"}</h2>
            {!pick ? (
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {card("film", "Film or series", ".mp4 · .mov · .mkv — 1080p / 4K, subtitles .srt / .vtt", ["Goes to Davimaxx TV", "Free with ads, rent or buy", "Attach a Davimaxx soundtrack"], FILM_ICON)}
                {card("track", "Music release", ".wav · .flac · .mp3 — single, EP, album or soundtrack", ["Goes to Davimaxx Music", "Streaming or purchase", "Offer it to Davimaxx filmmakers"], MUSIC_ICON)}
              </div>
            ) : (
              <div className="mt-4">
                <button onClick={() => setPick(null)} className="mb-3 text-xs text-mist underline hover:text-white">← Change format</button>
                <UploadForm defaultKind={pick} wizard soundtracks={soundtracks} films={films} />
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

const LINKS_KEY = "davimax.studio.links";
function readLinks(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(LINKS_KEY) ?? "{}");
  } catch {
    return {};
  }
}

/** "Link soundtrack" on a film, or "Link to film" on a music release (marks it as the official score). */
export function CrossLink({ itemId, mode, options, initial }: { itemId: string; mode: "tv" | "music"; options: string[]; initial?: string }) {
  const [value, setValue] = useState(initial ?? "");
  const [editing, setEditing] = useState(false);
  useEffect(() => {
    const v = readLinks()[itemId];
    if (v !== undefined) setValue(v);
  }, [itemId]);
  const save = (v: string) => {
    setValue(v);
    setEditing(false);
    const all = readLinks();
    all[itemId] = v;
    try {
      localStorage.setItem(LINKS_KEY, JSON.stringify(all));
    } catch {}
  };
  const label = mode === "tv" ? "Link soundtrack" : "Link to film";
  if (editing)
    return (
      <select autoFocus defaultValue={value} onChange={(e) => save(e.target.value)} onBlur={() => setEditing(false)} aria-label={label} className="max-w-[190px] rounded-full bg-white/10 px-3 py-1.5 text-xs outline-none">
        <option value="">None</option>
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    );
  return value ? (
    <button onClick={() => setEditing(true)} className="inline-flex max-w-[200px] items-center gap-1.5 truncate rounded-full bg-[#e3d3c1]/15 px-3 py-1.5 text-xs text-[#ecdcc8] ring-1 ring-[#cdb69e]/40" title={value}>
      <Glyph d={mode === "tv" ? MUSIC_ICON : FILM_ICON} className="h-3.5 w-3.5 shrink-0" />
      <span className="truncate">{mode === "tv" ? "Score: " : "Score of "}{value}</span>
    </button>
  ) : (
    <button onClick={() => setEditing(true)} className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs whitespace-nowrap ring-1 ring-white/20 hover:bg-white/5">
      <Glyph d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" className="h-3.5 w-3.5" />
      {label}
    </button>
  );
}

const SYNC_KEY = "davimax.studio.sync";

/** Music mode: which of your tracks Davimaxx filmmakers may use, and your share when they do. */
export function SyncOptIn({ tracks }: { tracks: { id: string; title: string; release: string }[] }) {
  const [state, setState] = useState<Record<string, number>>({});
  useEffect(() => {
    try {
      setState(JSON.parse(localStorage.getItem(SYNC_KEY) ?? "{}"));
    } catch {}
  }, []);
  const set = (id: string, pct: number | null) => {
    const next = { ...state };
    if (pct === null) delete next[id];
    else next[id] = pct;
    setState(next);
    try {
      localStorage.setItem(SYNC_KEY, JSON.stringify(next));
    } catch {}
  };
  return (
    <ul className="divide-y divide-white/10">
      {tracks.map((t) => {
        const on = state[t.id] !== undefined;
        const pct = state[t.id] ?? 15;
        return (
          <li key={t.id} className="flex flex-wrap items-center gap-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="font-medium">{t.title}</p>
              <p className="text-xs text-mist">{t.release}</p>
            </div>
            {on && (
              <label className="flex items-center gap-2 text-xs text-mist">
                Your share
                <input type="range" min={10} max={50} step={5} value={pct} onChange={(e) => set(t.id, Number(e.target.value))} className="w-28 accent-[#cdb69e]" aria-label={`Your share for ${t.title}`} />
                <span className="w-9 font-mono text-[#f2e6d8]">{pct}%</span>
              </label>
            )}
            <button role="switch" aria-checked={on} aria-label={`Offer ${t.title} to Davimaxx filmmakers`} onClick={() => set(t.id, on ? null : 15)} className={`relative h-7 w-12 shrink-0 rounded-full transition ${on ? "bg-sand-300" : "bg-white/15"}`}>
              <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? "left-6" : "left-1"}`} />
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** TV mode: request a track from the sync library for one of your films. */
export function UseInFilm({ trackTitle, films }: { trackTitle: string; films: string[] }) {
  const [film, setFilm] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  if (film) return <span className="text-xs text-[#d5e0c8]">✓ Added to {film}</span>;
  if (open)
    return (
      <select autoFocus defaultValue="" onChange={(e) => e.target.value && setFilm(e.target.value)} onBlur={() => setOpen(false)} aria-label={`Use ${trackTitle} in`} className="rounded-full bg-white/10 px-3 py-1.5 text-xs outline-none">
        <option value="" disabled>Choose a film…</option>
        {films.map((f) => <option key={f} value={f}>{f}</option>)}
      </select>
    );
  return (
    <button onClick={() => setOpen(true)} className="rounded-full px-3 py-1.5 text-xs whitespace-nowrap ring-1 ring-white/20 hover:bg-white/5">
      Use in a film
    </button>
  );
}
