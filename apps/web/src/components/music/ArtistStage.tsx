"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { formatDuration } from "@davimax/core/format";
import type { PlayableTrack } from "@/lib/music";
import { useMusic } from "./MusicProvider";
import { Cover } from "./Cover";

interface Props {
  artistId: string;
  name: string;
  verified?: boolean;
  genres: string[];
  image?: string;
  /** Transparent PNG/WebP of the artist; without it the portrait is feathered into the stage. */
  cutout?: string;
  from: string;
  to: string;
  tracks: PlayableTrack[];
}

/**
 * Artist "stage", a mix of the user's five music-poster references: a warm studio backdrop,
 * a curved 3D carousel of song cards, a wide glass player passing *behind* the artist, a glass
 * track list, the name signed in a corner and the genres stacked like a motto.
 * Extra: the whole scene moves in depth with the pointer, and rings pulse on the floor while music plays.
 * Davimaxx sand palette only.
 */
export function ArtistStage(p: Props) {
  const m = useMusic();
  const stage = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const drag = useRef<{ x: number; i: number } | null>(null);
  const n = p.tracks.length;
  const current = m.current && p.tracks.find((t) => t.id === m.current!.id);
  const isPlaying = Boolean(current && m.playing);

  // Follow the playing track in the carousel.
  useEffect(() => {
    if (!current) return;
    const i = p.tracks.findIndex((t) => t.id === current.id);
    if (i >= 0) setActive(i);
  }, [current, p.tracks]);

  const go = useCallback((i: number) => setActive(((i % n) + n) % n), [n]);

  // Pointer depth: each layer moves by its own amount.
  useEffect(() => {
    const el = stage.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * 2 - 1;
      const y = ((e.clientY - r.top) / r.height) * 2 - 1;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        el.style.setProperty("--mx", x.toFixed(3));
        el.style.setProperty("--my", y.toFixed(3));
      });
    };
    const leave = () => {
      el.style.setProperty("--mx", "0");
      el.style.setProperty("--my", "0");
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
    };
  }, []);

  const playAt = (i: number) => {
    const t = p.tracks[i];
    if (!t?.src) return;
    if (current?.id === t.id) m.toggle();
    else m.playList(p.tracks, t.id);
  };

  const shown = current ?? p.tracks[active];
  const dur = current ? m.duration || current.durationSec : shown?.durationSec ?? 0;
  const progress = current && dur ? m.position / dur : 0;
  const signature = p.name.split(" ").slice(-1)[0];

  return (
    <section
      ref={stage}
      aria-label={`${p.name} stage`}
      data-playing={isPlaying || undefined}
      className="artist-stage relative isolate overflow-hidden rounded-[36px] select-none"
    >
      <p className="label absolute inset-x-0 top-6 hidden text-center text-sand-50/80 md:block">Davimaxx · Play your story</p>

      {/* Curved song carousel */}
      <div
        className="depth-1 absolute inset-x-0 top-24 h-[250px] [perspective:1600px] md:top-16 md:h-[340px]"
        onPointerDown={(e) => (drag.current = { x: e.clientX, i: active })}
        onPointerUp={(e) => {
          const d = drag.current;
          drag.current = null;
          if (d && Math.abs(e.clientX - d.x) > 40) go(d.i - Math.round((e.clientX - d.x) / 120));
        }}
        onWheel={(e) => {
          if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 20) go(active + Math.sign(e.deltaX));
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") go(active + 1);
          if (e.key === "ArrowLeft") go(active - 1);
        }}
        role="listbox"
        aria-label="Songs"
        tabIndex={0}
      >
        <div className="relative mx-auto h-full w-full [transform-style:preserve-3d]">
          {p.tracks.map((t, i) => {
            let d = i - active;
            if (d > n / 2) d -= n;
            if (d < -n / 2) d += n;
            const off = Math.abs(d);
            if (off > 3) return null;
            const center = d === 0;
            const playingThis = current?.id === t.id && m.playing;
            return (
              <button
                key={t.id}
                role="option"
                aria-selected={center}
                aria-label={center ? `${t.title}${t.src ? ", play" : ", locked"}` : t.title}
                onClick={() => (center ? playAt(i) : go(i))}
                className="stage-card absolute top-0 left-1/2 flex h-full w-[150px] flex-col overflow-hidden rounded-[22px] text-left md:w-[230px]"
                style={{
                  transform: `translateX(calc(-50% + ${d} * var(--card-step))) translateZ(${-off * 150}px) rotateY(${-d * 24}deg) scale(${center ? 1 : 0.9})`,
                  zIndex: 10 - off,
                  opacity: off === 3 ? 0 : 1 - off * 0.12,
                  filter: center ? "none" : `brightness(${1 - off * 0.16}) saturate(${1 - off * 0.15})`,
                }}
              >
                <Cover from={t.from} to={t.to} className="relative min-h-0 flex-1" />
                <span className="pointer-events-none absolute inset-x-0 top-0 bottom-[58px] flex flex-col justify-end p-3 md:bottom-[66px] md:p-4">
                  <span className="font-mono text-[9px] tracking-[0.3em] text-sand-50/70 uppercase">{t.albumTitle}</span>
                  <span className="font-display mt-1 text-xl leading-[1.05] font-semibold text-sand-50 md:text-[26px]">{t.title.split(" in ")[0]}</span>
                  {center && (
                    <span aria-hidden className={`stage-wave mt-3 flex h-5 items-end gap-[3px] ${playingThis ? "is-on" : ""}`}>
                      {Array.from({ length: 22 }, (_, k) => (
                        <i key={k} style={{ animationDelay: `${(k * 97) % 600}ms` }} />
                      ))}
                    </span>
                  )}
                </span>
                <span className="flex h-[58px] shrink-0 flex-col justify-center px-3 text-center md:h-[66px]">
                  <span className="truncate text-[12px] font-medium text-sand-50 md:text-sm">{t.title}</span>
                  <span className="truncate text-[10px] text-sand-100/70 md:text-xs">{t.artistName}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Wide glass player (behind the artist) */}
      <div className="depth-2 absolute inset-x-3 top-[362px] z-10 md:inset-x-[5%] md:top-[430px]">
        <div className="glass flex h-[72px] items-center gap-3 rounded-full px-4 md:h-[84px] md:gap-5 md:px-7">
          <div className="flex shrink-0 items-center gap-1">
            <StageIcon label="Previous" onClick={() => (current ? m.prev() : go(active - 1))} d="M7 6v12M18 6l-8.5 6 8.5 6Z" />
            <button
              onClick={() => (current ? m.toggle() : playAt(active))}
              aria-label={isPlaying ? "Pause" : "Play"}
              className="btn grid h-11 w-11 place-items-center rounded-full ring-1 ring-white/25 hover:bg-white/10"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden>
                <path d={isPlaying ? "M7 5h3.5v14H7zm6.5 0H17v14h-3.5z" : "M8.5 5.5v13l10-6.5z"} />
              </svg>
            </button>
            <StageIcon label="Next" onClick={() => (current ? m.next() : go(active + 1))} d="M17 6v12M6 6l8.5 6L6 18Z" />
          </div>
          {shown && (
            <div className="flex min-w-0 flex-1 items-center gap-3 md:max-w-[34%]">
              <Cover from={shown.from} to={shown.to} className="h-11 w-11 shrink-0 rounded-lg ring-1 ring-sand-200/60" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{shown.title}</p>
                <p className="truncate text-xs text-mist">{shown.artistName}</p>
                <div className="mt-1.5 h-[3px] overflow-hidden rounded-full bg-white/15">
                  <div className="h-full rounded-full bg-sand-50" style={{ width: `${progress * 100}%` }} />
                </div>
              </div>
            </div>
          )}
          <div className="ml-auto hidden items-center gap-2 md:flex">
            <button
              onClick={() => m.follow(p.artistId, !m.isFollowing(p.artistId))}
              aria-pressed={m.isFollowing(p.artistId)}
              className="btn rounded-full px-4 py-2 text-xs ring-1 ring-white/25 hover:bg-white/10"
            >
              {m.isFollowing(p.artistId) ? "Following" : "Follow"}
            </button>
            <span className="font-mono text-[11px] text-mist tabular-nums">
              {formatDuration(current ? m.position : 0)} / {formatDuration(dur)}
            </span>
          </div>
        </div>
      </div>

      {/* Floor: spotlight, shadow and rings that pulse with the music */}
      <div aria-hidden className="stage-floor absolute inset-x-0 bottom-0 h-[34%]" />
      <div aria-hidden className="depth-3 stage-rings absolute bottom-[3%] left-[64%] hidden h-[90px] w-[420px] -translate-x-1/2 md:block">
        <i />
        <i />
        <i />
      </div>

      {/* The artist, standing in front of the player */}
      {p.image && (
        <div className="depth-3 pointer-events-none absolute right-[-10%] bottom-0 z-20 hidden h-[78%] w-[56%] md:block lg:right-[6%] lg:w-[40%]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={p.cutout ?? p.image}
            alt={p.name}
            className={`h-full w-full object-contain object-bottom ${p.cutout ? "" : "stage-feather"}`}
          />
        </div>
      )}

      {/* Track list */}
      <div className="depth-2 absolute inset-x-3 top-[450px] z-10 md:top-auto md:right-auto md:bottom-8 md:left-[5%] md:w-[46%]">
        <ol className="glass divide-y divide-white/10 overflow-hidden rounded-[22px]">
          {p.tracks.slice(0, 5).map((t, i) => {
            const on = current?.id === t.id;
            return (
              <li key={t.id}>
                <button
                  onClick={() => playAt(i)}
                  disabled={!t.src}
                  className={`flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-white/8 disabled:opacity-50 ${on ? "bg-white/10" : ""}`}
                >
                  <Cover from={t.from} to={t.to} className="h-9 w-9 shrink-0 rounded-md" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm">{t.title}</span>
                    <span className="block truncate text-xs text-mist">{t.artistName}</span>
                  </span>
                  <span className="font-mono text-[11px] text-mist tabular-nums">{t.src ? formatDuration(t.durationSec) : "Premium"}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      {/* Signed name and motto */}
      <div className="absolute top-6 left-6 z-30 md:top-auto md:right-8 md:bottom-8 md:left-auto md:text-right">
        <ul className="mb-3 hidden font-mono text-[11px] leading-5 tracking-[0.25em] text-sand-50/85 uppercase md:block">
          {p.genres.map((g) => (
            <li key={g}>{g}</li>
          ))}
        </ul>
        {p.verified && <p className="label text-sand-50/75">Verified artist</p>}
        <h1 className="font-display text-3xl leading-none font-semibold text-sand-50 drop-shadow-[0_4px_18px_rgb(34_27_23/0.6)] md:text-5xl">{p.name}</h1>
        <p aria-hidden className="font-display -mt-1 hidden -rotate-6 text-4xl text-sand-50/45 italic md:block">
          {signature}
        </p>
      </div>
    </section>
  );
}

function StageIcon({ label, onClick, d }: { label: string; onClick: () => void; d: string }) {
  return (
    <button onClick={onClick} aria-label={label} className="btn grid h-9 w-9 place-items-center rounded-full hover:bg-white/10">
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" stroke="currentColor" strokeWidth="1.5" aria-hidden>
        <path d={d} />
      </svg>
    </button>
  );
}
