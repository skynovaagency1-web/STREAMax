"use client";

import { useMusic } from "./MusicProvider";

export function FollowButton({ artistId }: { artistId: string }) {
  const m = useMusic();
  const on = m.isFollowing(artistId);
  return (
    <button
      onClick={() => m.follow(artistId, !on)}
      aria-pressed={on}
      className={`rounded-full px-5 py-2.5 text-sm font-semibold ring-1 transition ${on ? "bg-white/15 ring-white/20" : "ring-white/30 hover:bg-white/10"}`}
    >
      {on ? "Following" : "Follow"}
    </button>
  );
}
