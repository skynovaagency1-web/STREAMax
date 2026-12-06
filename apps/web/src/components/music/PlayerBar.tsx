"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { formatDuration } from "@davimax/core/format";
import { useMusic } from "./MusicProvider";
import { musicLink } from "@/lib/links";
import { Cover } from "./Cover";
import { BulgeSlider } from "../BulgeSlider";

/**
 * Floating player after the reference photo: a frosted pill with the controls,
 * joined to a round disc showing the artwork, which turns while music plays.
 * Seek bar is a keyboard-accessible slider (structure adapted from 21st.dev "Glass Player").
 */
export function PlayerBar({ inline = false, docked = false }: { inline?: boolean; docked?: boolean } = {}) {
  const m = useMusic();
  const t = m.current;
  if (!t) return null;
  const dur = m.duration || t.durationSec;
  return (
    <div className={inline ? "pointer-events-auto flex justify-center" : docked ? "fixed inset-x-0 bottom-4 z-50 flex justify-center px-3" : "fixed inset-x-0 bottom-24 z-50 flex justify-center px-3 md:bottom-4"}>
      <div className="flex items-center">
        <div className="glass relative z-10 flex w-[min(30rem,calc(100vw-7.5rem))] flex-col gap-1.5 rounded-full py-3 pr-14 pl-6 sm:pr-16">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{t.title}</p>
              <Link href={musicLink(`/artist/${t.artistSlug}`)} className="block truncate text-xs text-mist hover:text-white">
                {t.artistName}
              </Link>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <IconButton label="Previous" onClick={m.prev} d="M7 6v12M18 6l-8.5 6 8.5 6Z" />
              <button
                onClick={m.toggle}
                aria-label={m.playing ? "Pause" : "Play"}
                className="btn grid h-11 w-11 place-items-center rounded-full ring-1 ring-white/25 hover:bg-white/10"
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden>
                  <path d={m.playing ? "M7 5h3.5v14H7zm6.5 0H17v14h-3.5z" : "M8.5 5.5v13l10-6.5z"} />
                </svg>
              </button>
              <IconButton label="Next" onClick={m.next} d="M17 6v12M6 6l8.5 6L6 18Z" />
              <VolumeButton />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] text-mist tabular-nums">{formatDuration(m.position)}</span>
            <Scrubber value={dur ? m.position / dur : 0} onChange={(v) => m.seek(v * dur)} />
            <span className="font-mono text-[10px] text-mist tabular-nums">{formatDuration(dur)}</span>
          </div>
        </div>
        <Link
          href={musicLink(`/album/${t.albumSlug}`)}
          aria-label={`${t.albumTitle}, open album`}
          className="glass -ml-12 grid h-[92px] w-[92px] shrink-0 place-items-center rounded-full p-1.5"
        >
          <Cover
            from={t.from}
            to={t.to}
            image={t.image}
            className={`h-full w-full rounded-full ${m.playing ? "animate-[spin_12s_linear_infinite] motion-reduce:animate-none" : ""}`}
          />
        </Link>
      </div>
    </div>
  );
}

/**
 * Seek bar. The thumb is a small dot that turns into a liquid-glass drop while you
 * hover or drag, magnifying the bar under it (after the user's button reference).
 */
function Scrubber({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(false);
  const [w, setW] = useState(0);
  const set = (x: number) => {
    const r = ref.current?.getBoundingClientRect();
    if (r) onChange(Math.min(1, Math.max(0, (x - r.left) / r.width)));
  };
  const zoom = 1.6;
  return (
    <div
      ref={ref}
      role="slider"
      tabIndex={0}
      aria-label="Seek"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value * 100)}
      onPointerEnter={() => {
        setW(ref.current?.offsetWidth ?? 0);
        setActive(true);
      }}
      onPointerLeave={(e) => e.buttons !== 1 && setActive(false)}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        setW(e.currentTarget.offsetWidth);
        setActive(true);
        set(e.clientX);
      }}
      onPointerMove={(e) => e.buttons === 1 && set(e.clientX)}
      onPointerUp={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) setActive(false);
      }}
      onFocus={() => setW(ref.current?.offsetWidth ?? 0)}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") onChange(Math.min(1, value + 0.05));
        if (e.key === "ArrowLeft") onChange(Math.max(0, value - 0.05));
      }}
      className="group relative mx-3 flex h-6 flex-1 cursor-pointer touch-none items-center"
    >
      <div className="relative h-1 w-full overflow-hidden rounded-full bg-white/20">
        <div className="brand-gradient absolute inset-y-0 left-0 rounded-full" style={{ width: `${value * 100}%` }} />
      </div>
      <span className="seek-lens" data-active={active ? "" : undefined} style={{ left: `${value * 100}%` }} aria-hidden>
        {active && w > 0 && (
          <span className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-white/25" style={{ width: w * zoom, left: `calc(50% - ${value * w * zoom}px)` }}>
            <span className="brand-gradient absolute inset-y-0 left-0 rounded-full" style={{ width: `${value * 100}%` }} />
          </span>
        )}
      </span>
    </div>
  );
}

function IconButton({ label, onClick, d }: { label: string; onClick: () => void; d: string }) {
  return (
    <button onClick={onClick} aria-label={label} className="btn grid h-9 w-9 place-items-center rounded-full text-mist hover:bg-white/10 hover:text-white">
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden>
        <path d={d} />
      </svg>
    </button>
  );
}

/** Volume: a glass popover with the bulge slider (after the user's slider reference). */
function VolumeButton() {
  const m = useMusic();
  const [open, setOpen] = useState(false);
  const d =
    m.volume === 0
      ? "M4 9v6h4l5 4V5L8 9H4Zm12 0 5 6m0-6-5 6"
      : "M4 9v6h4l5 4V5L8 9H4Zm12.5-.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12";
  return (
    <div className="relative hidden sm:block">
      <button
        onClick={() => setOpen(!open)}
        aria-label="Volume"
        aria-expanded={open}
        className="btn grid h-9 w-9 place-items-center rounded-full text-mist hover:bg-white/10 hover:text-white"
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d={d} />
        </svg>
      </button>
      {open && (
        <div
          className="absolute bottom-14 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-[28px] border border-white/10 py-4 pr-5 pl-3 shadow-[0_30px_60px_-20px_rgb(0_0_0/0.6)]"
          style={{ background: "rgb(46 36 29 / 0.97)" }}
        >
          <BulgeSlider label="Volume" value={m.volume} onChange={m.setVolume} height={200} />
          <span className="w-14 text-right text-4xl leading-none font-light text-amber tabular-nums">{Math.round(m.volume * 100)}</span>
        </div>
      )}
    </div>
  );
}
