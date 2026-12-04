"use client";

import Link from "next/link";
import { formatDuration } from "@davimax/core/format";
import { useMusic } from "./MusicProvider";
import { Cover } from "./Cover";

/** Floating pill player, shown once something plays. */
export function PlayerBar() {
  const m = useMusic();
  const t = m.current;
  if (!t) return null;
  const dur = m.duration || t.durationSec;
  return (
    <div className="fixed inset-x-0 bottom-3 z-50 px-3">
      <div className="glass mx-auto flex max-w-3xl items-center gap-3 rounded-full py-2 pr-4 pl-2 shadow-2xl">
        <Cover from={t.from} to={t.to} image={t.image} className="h-12 w-12 shrink-0 rounded-full" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{t.title}</p>
          <Link href={`/music/artist/${t.artistSlug}`} className="truncate text-xs text-mist hover:text-white">
            {t.artistName}
          </Link>
          <input
            type="range"
            min={0}
            max={Math.max(1, Math.floor(dur))}
            value={Math.floor(m.position)}
            onChange={(e) => m.seek(Number(e.target.value))}
            aria-label="Seek"
            className="mt-1 block h-1 w-full cursor-pointer accent-[var(--color-amber)]"
          />
        </div>
        <span className="hidden w-20 text-right text-xs text-mist tabular-nums sm:block">
          {formatDuration(m.position)} / {formatDuration(dur)}
        </span>
        <div className="flex items-center gap-1">
          <IconButton label="Previous" onClick={m.prev} d="M6 6h2v12H6zm3.5 6 8.5 6V6z" />
          <button
            onClick={m.toggle}
            aria-label={m.playing ? "Pause" : "Play"}
            className="brand-gradient grid h-11 w-11 place-items-center rounded-full text-ink-950"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
              <path d={m.playing ? "M6 5h4v14H6zm8 0h4v14h-4z" : "M8 5v14l11-7z"} />
            </svg>
          </button>
          <IconButton label="Next" onClick={m.next} d="M16 6h2v12h-2zM6 18l8.5-6L6 6z" />
        </div>
      </div>
    </div>
  );
}

function IconButton({ label, onClick, d }: { label: string; onClick: () => void; d: string }) {
  return (
    <button onClick={onClick} aria-label={label} className="grid h-9 w-9 place-items-center rounded-full text-mist hover:bg-white/10 hover:text-white">
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor"><path d={d} /></svg>
    </button>
  );
}
