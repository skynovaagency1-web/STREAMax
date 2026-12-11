"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { PlayableTrack } from "@/lib/music";
import { HeadsetStage, INTRO_MS, audioGraphReady, preloadHeadset } from "./HeadsetStage";
import { HEARTBEAT_SEC, VIDEO_PLAY_EVENT, sendHeartbeat } from "@/lib/usage";

function onMusicPage() {
  return location.pathname.startsWith("/music") || location.hostname.startsWith("music.");
}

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
  pause: () => void;
  next: () => void;
  prev: () => void;
  seek: (sec: number) => void;
  volume: number;
  setVolume: (v: number) => void;
  /** Headset intro stage, opened when a listener starts a new track. */
  stageKey: number;
  closeStage: () => void;
  audioRef: React.RefObject<HTMLAudioElement | null>;
  // Library (one Davimaxx account: saved on the server when signed in, in this browser in demo mode)
  library: Library;
  isFollowing: (artistId: string) => boolean;
  follow: (artistId: string, on: boolean) => void;
  isLiked: (trackId: string) => boolean;
  like: (trackId: string, on: boolean) => void;
  createPlaylist: (name: string, firstTrackId?: string) => void;
  addToPlaylist: (playlistId: string, trackId: string) => void;
  deletePlaylist: (playlistId: string) => void;
  /** Recently played track ids, newest first (kept in this browser). */
  recent: string[];
  /** Open the "Now playing" scene when a new track starts. */
  autoStage: boolean;
  setAutoStage: (on: boolean) => void;
  /** Open the "Now playing" scene for the current track. */
  openStage: () => void;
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
  const [stageKey, setStageKey] = useState(0);
  const [recent, setRecent] = useState<string[]>([]);
  const [autoStage, setAutoStageState] = useState(true);
  useEffect(() => {
    try {
      setRecent(JSON.parse(localStorage.getItem("davimax.music.recent") ?? "[]"));
      setAutoStageState(localStorage.getItem("davimax.music.autoStage") !== "0");
    } catch {}
  }, []);
  const intro = useRef(false);
  const fade = useRef<number | null>(null);

  // Warm up the 3D headset once the page is idle (Music pages only; the TV pages just get the mini-player).
  useEffect(() => {
    if (!onMusicPage()) return;
    const id = window.setTimeout(preloadHeadset, 1500);
    return () => window.clearTimeout(id);
  }, []);

  // A film or episode started on Davimaxx TV: pause the music.
  useEffect(() => {
    const stop = () => audio.current?.pause();
    window.addEventListener(VIDEO_PLAY_EVENT, stop);
    return () => window.removeEventListener(VIDEO_PLAY_EVENT, stop);
  }, []);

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

  // Listen-time heartbeat: every 30 s of actual playback is reported, which feeds the monthly 70% artist pool.
  useEffect(() => {
    if (!playing || !current) return;
    const id = window.setInterval(() => sendHeartbeat("music_track", current.id), HEARTBEAT_SEC * 1000);
    return () => window.clearInterval(id);
  }, [playing, current?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Remember what was played.
  useEffect(() => {
    if (!current) return;
    setRecent((r) => {
      const next = [current.id, ...r.filter((x) => x !== current.id)].slice(0, 30);
      try {
        localStorage.setItem("davimax.music.recent", JSON.stringify(next));
      } catch {}
      return next;
    });
  }, [current?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Load and play the current track.
  useEffect(() => {
    const a = audio.current;
    if (!a || !current?.src) return;
    a.src = current.src;
    if (fade.current) window.clearInterval(fade.current);
    // During the headset intro the track starts silent and fades in once the spin ends.
    const withIntro = intro.current && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    intro.current = false;
    const target = volume;
    a.volume = withIntro ? 0 : target;
    a.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    if (withIntro) {
      const t0 = performance.now() + INTRO_MS;
      fade.current = window.setInterval(() => {
        const k = (performance.now() - t0) / 600;
        if (k < 0) return;
        a.volume = Math.min(1, k) * target;
        if (k >= 1 && fade.current) window.clearInterval(fade.current);
      }, 40);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
      // The headset intro belongs to the Music pages; on the TV pages a track just starts in the mini-player.
      const stage = autoStage && onMusicPage();
      intro.current = stage;
      if (stage) setStageKey(Date.now());
      setQueue(list);
      setIndex(i);
    },
    pause: () => audio.current?.pause(),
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
      if (fade.current) window.clearInterval(fade.current);
      if (audio.current) audio.current.volume = x;
    },
    stageKey,
    closeStage: () => setStageKey(0),
    openStage: () => current && setStageKey(Date.now()),
    recent,
    autoStage,
    setAutoStage: (on) => {
      setAutoStageState(on);
      try {
        localStorage.setItem("davimax.music.autoStage", on ? "1" : "0");
      } catch {}
    },
    audioRef: audio,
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
      {stageKey > 0 && current && <HeadsetStage key={stageKey} />}
      <audio
        ref={audio}
        preload="none"
        crossOrigin="anonymous"
        onError={(e) => {
          // Host without CORS: play it plainly (the stage then animates without real audio data).
          const a = e.currentTarget;
          if (a.crossOrigin && !audioGraphReady()) {
            a.removeAttribute("crossorigin");
            const src = a.src;
            a.src = src;
            a.play().catch(() => {});
          }
        }}
        onTimeUpdate={(e) => setPosition(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onPause={() => setPlaying(false)}
        onPlay={() => setPlaying(true)}
        onEnded={() => setIndex((i) => (i + 1 < queue.length ? i + 1 : i))}
      />
    </Ctx.Provider>
  );
}

/** The player, or null outside it. */
export function useOptionalMusic() {
  return useContext(Ctx);
}

export function useMusic() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useMusic must be used inside MusicProvider");
  return v;
}
