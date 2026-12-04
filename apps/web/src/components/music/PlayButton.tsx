"use client";

import type { PlayableTrack } from "@/lib/music";
import { useMusic } from "./MusicProvider";

/** Big round play button for an artist, album or playlist. */
export function PlayButton({ tracks, label = "Play" }: { tracks: PlayableTrack[]; label?: string }) {
  const m = useMusic();
  const playable = tracks.some((t) => t.src);
  const isThis = m.current && tracks.some((t) => t.id === m.current!.id);
  return (
    <button
      disabled={!playable}
      onClick={() => (isThis ? m.toggle() : m.playList(tracks))}
      className="btn brand-gradient inline-flex items-center gap-2 rounded-full px-6 py-3 font-semibold text-on-accent disabled:opacity-40"
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
        <path d={isThis && m.playing ? "M6 5h4v14H6zm8 0h4v14h-4z" : "M8 5v14l11-7z"} />
      </svg>
      {isThis && m.playing ? "Pause" : label}
    </button>
  );
}
