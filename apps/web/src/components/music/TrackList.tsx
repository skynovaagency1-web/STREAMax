"use client";

import Link from "next/link";
import { useState } from "react";
import { formatDuration } from "@davimax/core/format";
import type { PlayableTrack } from "@/lib/music";
import { useMusic } from "./MusicProvider";

/** Numbered track list: play, like, add to playlist. Locked Premium tracks link to the Premium page. */
export function TrackList({ tracks, showAlbum = true }: { tracks: PlayableTrack[]; showAlbum?: boolean }) {
  const m = useMusic();
  return (
    <ol className="divide-y divide-white/5">
      {tracks.map((t, i) => {
        const active = m.current?.id === t.id;
        return (
          <li key={t.id} className={`group flex items-center gap-3 rounded-2xl px-3 py-2.5 hover:bg-white/5 ${active ? "bg-white/5" : ""}`}>
            {t.src ? (
              <button
                onClick={() => m.playList(tracks, t.id)}
                aria-label={active && m.playing ? `Pause ${t.title}` : `Play ${t.title}`}
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-mist ring-1 ring-white/10 group-hover:bg-white/10 group-hover:text-white"
              >
                {active && m.playing ? (
                  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor"><path d="M6 5h4v14H6zm8 0h4v14h-4z" /></svg>
                ) : (
                  <span className="text-xs tabular-nums group-hover:hidden">{i + 1}</span>
                )}
                {!(active && m.playing) && (
                  <svg viewBox="0 0 24 24" className="hidden h-4 w-4 group-hover:block" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
                )}
              </button>
            ) : (
              <Link href="/music/premium" aria-label="Music Premium only" className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-amber ring-1 ring-amber/30">
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2"><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
              </Link>
            )}
            <div className="min-w-0 flex-1">
              <p className={`truncate text-sm font-medium ${active ? "text-amber" : ""}`}>{t.title}</p>
              <p className="truncate text-xs text-mist">
                <Link href={`/music/artist/${t.artistSlug}`} className="hover:text-white">{t.artistName}</Link>
                {showAlbum && (
                  <>
                    {" · "}
                    <Link href={`/music/album/${t.albumSlug}`} className="hover:text-white">{t.albumTitle}</Link>
                  </>
                )}
                {t.premium && <span className="ml-2 rounded bg-amber/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber uppercase">Premium</span>}
              </p>
            </div>
            <LikeButton trackId={t.id} />
            <AddToPlaylist trackId={t.id} />
            <span className="w-12 text-right text-xs text-mist tabular-nums">{formatDuration(t.durationSec)}</span>
          </li>
        );
      })}
    </ol>
  );
}

function LikeButton({ trackId }: { trackId: string }) {
  const m = useMusic();
  const liked = m.isLiked(trackId);
  return (
    <button
      onClick={() => m.like(trackId, !liked)}
      aria-pressed={liked}
      aria-label={liked ? "Remove from liked songs" : "Like"}
      className={`grid h-8 w-8 place-items-center rounded-full hover:bg-white/10 ${liked ? "text-amber" : "text-mist"}`}
    >
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill={liked ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2">
        <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />
      </svg>
    </button>
  );
}

function AddToPlaylist({ trackId }: { trackId: string }) {
  const m = useMusic();
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label="Add to playlist"
        aria-expanded={open}
        className="grid h-8 w-8 place-items-center rounded-full text-mist hover:bg-white/10 hover:text-white"
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14" /></svg>
      </button>
      {open && (
        <div className="glass absolute right-0 z-30 mt-1 w-52 rounded-2xl p-2 text-sm shadow-xl">
          {m.library.playlists.map((p) => (
            <button
              key={p.id}
              onClick={() => {
                m.addToPlaylist(p.id, trackId);
                setOpen(false);
              }}
              className="block w-full truncate rounded-xl px-3 py-2 text-left hover:bg-white/10"
            >
              {p.name}
            </button>
          ))}
          <button
            onClick={() => {
              m.createPlaylist(`My playlist ${m.library.playlists.length + 1}`, trackId);
              setOpen(false);
            }}
            className="block w-full rounded-xl px-3 py-2 text-left text-amber hover:bg-white/10"
          >
            + New playlist
          </button>
        </div>
      )}
    </div>
  );
}
