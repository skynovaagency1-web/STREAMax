"use client";

import { useMusic } from "./MusicProvider";

/** `bubble`: the round glass "+ Follow" bubble from the hero. */
export function FollowButton({ artistId, bubble = false }: { artistId: string; bubble?: boolean }) {
  const m = useMusic();
  const on = m.isFollowing(artistId);
  if (bubble) {
    return (
      <button onClick={() => m.follow(artistId, !on)} aria-pressed={on} className="liquid liquid-press flex items-center gap-3 rounded-full py-2 pr-5 pl-2 text-sm">
        <span className="grid h-8 w-8 place-items-center rounded-full liquid" aria-hidden>{on ? "✓" : "+"}</span>
        {on ? "Following" : "Follow"}
      </button>
    );
  }
  return (
    <button
      onClick={() => m.follow(artistId, !on)}
      aria-pressed={on}
      className={`btn rounded-full px-5 py-2.5 text-sm font-semibold ring-1 transition ${on ? "bg-white/15 ring-white/20" : "ring-white/30 hover:bg-white/10"}`}
    >
      {on ? "Following" : "Follow"}
    </button>
  );
}
