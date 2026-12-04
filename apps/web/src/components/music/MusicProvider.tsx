"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { PlayableTrack } from "@/lib/music";

export interface UserPlaylist {
  id: string;
  name: string;
  trackIds: string[];
}

interface Library {
  follows: string[];
  liked: string[];
  playlists: UserPlaylist[];
}

interface MusicState {
  // Player
  queue: PlayableTrack[];
  current: PlayableTrack | null;
  playing: boolean;
  position: number;
  duration: number;
  playList: (tracks: PlayableTrack[], startId?: string) => void;
  toggle: () => void;
  next: () => void;
  prev: () => void;
  seek: (sec: number) => void;
  volume: number;
  setVolume: (v: number) => void;
  // Library (one Davimax account: saved on the server when signed in, in this browser in demo mode)
  library: Library;
  isFollowing: (artistId: string) => boolean;
  follow: (artistId: string, on: boolean) => void;
  isLiked: (trackId: string) => boolean;
  like: (trackId: string, on: boolean) => void;
  createPlaylist: (name: string, firstTrackId?: string) => void;
  addToPlaylist: (playlistId: string, trackId: string) => void;
  deletePlaylist: (playlistId: string) => void;
}

const Ctx = createContext<MusicState | null>(null);
const KEY = "davimax.music.library";
const EMPTY: Library = { follows: [], liked: [], playlists: [] };

export function MusicProvider({ children, signedIn }: { children: React.ReactNode; signedIn: boolean }) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [queue, setQueue] = useState<PlayableTrack[]>([]);
  const [index, setIndex] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [library, setLibrary] = useState<Library>(EMPTY);
  const [volume, setVolumeState] = useState(0.8);

  // Load the library.
  useEffect(() => {
    if (signedIn) {
      fetch("/api/music/library")
        .then((r) => (r.ok ? r.json() : EMPTY))
        .then(setLibrary)
        .catch(() => {});
    } else {
      try {
        const saved = localStorage.getItem(KEY);
        if (saved) setLibrary({ ...EMPTY, ...JSON.parse(saved) });
      } catch {}
    }
  }, [signedIn]);

  const save = useCallback(
    (next: Library, action?: Record<string, unknown>) => {
      setLibrary(next);
      if (signedIn && action) {
        fetch("/api/music/library", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(action) }).catch(() => {});
      } else if (!signedIn) {
        try {
          localStorage.setItem(KEY, JSON.stringify(next));
        } catch {}
      }
    },
    [signedIn],
  );

  const current = index >= 0 ? (queue[index] ?? null) : null;

  // Load and play the current track.
  useEffect(() => {
    const a = audio.current;
    if (!a || !current?.src) return;
    a.src = current.src;
    a.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
  }, [current?.id, current?.src]);

  const playable = (list: PlayableTrack[]) => list.filter((t) => t.src);

  const value: MusicState = {
    queue,
    current,
    playing,
    position,
    duration,
    playList: (tracks, startId) => {
      const list = playable(tracks);
      if (!list.length) return;
      const i = Math.max(0, startId ? list.findIndex((t) => t.id === startId) : 0);
      if (current && list[i]?.id === current.id) {
        value.toggle();
        return;
      }
      setQueue(list);
      setIndex(i);
    },
    toggle: () => {
      const a = audio.current;
      if (!a || !current) return;
      if (a.paused) a.play().then(() => setPlaying(true)).catch(() => {});
      else {
        a.pause();
        setPlaying(false);
      }
    },
    next: () => setIndex((i) => (i + 1 < queue.length ? i + 1 : i)),
    prev: () => {
      const a = audio.current;
      if (a && a.currentTime > 3) a.currentTime = 0;
      else setIndex((i) => Math.max(0, i - 1));
    },
    seek: (sec) => {
      if (audio.current) audio.current.currentTime = sec;
    },
    volume,
    setVolume: (v) => {
      const x = Math.min(1, Math.max(0, v));
      setVolumeState(x);
      if (audio.current) audio.current.volume = x;
    },
    library,
    isFollowing: (id) => library.follows.includes(id),
    follow: (artistId, on) =>
      save(
        { ...library, follows: on ? [...new Set([...library.follows, artistId])] : library.follows.filter((x) => x !== artistId) },
        { action: "follow", artistId, on },
      ),
    isLiked: (id) => library.liked.includes(id),
    like: (trackId, on) =>
      save(
        { ...library, liked: on ? [...new Set([...library.liked, trackId])] : library.liked.filter((x) => x !== trackId) },
        { action: "like", trackId, on },
      ),
    createPlaylist: (name, firstTrackId) => {
      const list = {
        id: `local-${Date.now().toString(36)}`,
        name: name.trim().slice(0, 80) || "My playlist",
        trackIds: firstTrackId ? [firstTrackId] : [],
      };
      setLibrary({ ...library, playlists: [...library.playlists, list] });
      if (!signedIn) {
        save({ ...library, playlists: [...library.playlists, list] });
        return;
      }
      // Signed in: the server assigns the id; reload the library once the playlist exists.
      const post = (body: object) =>
        fetch("/api/music/library", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).then((r) => r.json());
      post({ action: "createPlaylist", name: list.name })
        .then((r: { id?: string }) => (r.id && firstTrackId ? post({ action: "addToPlaylist", playlistId: r.id, trackId: firstTrackId }) : null))
        .then(() => fetch("/api/music/library"))
        .then((r) => r.json())
        .then(setLibrary)
        .catch(() => {});
    },
    addToPlaylist: (playlistId, trackId) =>
      save(
        {
          ...library,
          playlists: library.playlists.map((p) =>
            p.id === playlistId && !p.trackIds.includes(trackId) ? { ...p, trackIds: [...p.trackIds, trackId] } : p,
          ),
        },
        { action: "addToPlaylist", playlistId, trackId },
      ),
    deletePlaylist: (playlistId) =>
      save({ ...library, playlists: library.playlists.filter((p) => p.id !== playlistId) }, { action: "deletePlaylist", playlistId }),
  };

  return (
    <Ctx.Provider value={value}>
      {children}
      <audio
        ref={audio}
        preload="none"
        onTimeUpdate={(e) => setPosition(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onPause={() => setPlaying(false)}
        onPlay={() => setPlaying(true)}
        onEnded={() => setIndex((i) => (i + 1 < queue.length ? i + 1 : i))}
      />
    </Ctx.Provider>
  );
}

export function useMusic() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useMusic must be used inside MusicProvider");
  return v;
}
