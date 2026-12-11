"use client";

import { useCallback, useEffect, useState } from "react";

/*
 * The TV viewer's personal library, kept in this browser until Supabase is connected:
 * viewer profiles (how many depends on the plan) and, per profile, watch progress
 * (continue watching), My list, likes and playback settings.
 */

export interface Progress {
  titleId: string;
  /** Season and episode for series. */
  s?: number;
  e?: number;
  /** Seconds watched and total length. */
  pos: number;
  dur: number;
  /** When it was last watched (ms). */
  at: number;
}

export type Quality = "auto" | "720p" | "1080p" | "4K";

export interface TvSettings {
  subtitles: boolean;
  subtitleSize: "small" | "medium" | "large";
  subtitleLang: "fr" | "en";
  autoplayNext: boolean;
  autoplayPreviews: boolean;
  quality: Quality;
  dataSaver: boolean;
}

export const DEFAULT_SETTINGS: TvSettings = {
  subtitles: false,
  subtitleSize: "medium",
  subtitleLang: "fr",
  autoplayNext: true,
  autoplayPreviews: true,
  quality: "auto",
  dataSaver: false,
};

/** A viewer profile on the account. Each one keeps its own list, progress, likes and settings. */
export interface TvProfile {
  id: string;
  name: string;
  /** Avatar colour pair from the Davimaxx sand palette. */
  tone: number;
  photo?: string;
  /** Kids profile: only titles rated Tous publics or -10. */
  kids?: boolean;
}

export const PROFILE_TONES: [string, string][] = [
  ["#cdb69e", "#534133"],
  ["#bab0a7", "#221b17"],
  ["#8a7765", "#3b2f27"],
  ["#e8d9c6", "#6c5d50"],
  ["#9a8875", "#1a1511"],
];

const MAIN: TvProfile = { id: "main", name: "", tone: 0 };
const PROFILES_KEY = "davimax.tv.profiles";
const ACTIVE_KEY = "davimax.tv.activeProfile";
const BASE = {
  progress: "davimax.tv.progress",
  list: "davimax.tv.list",
  likes: "davimax.tv.likes",
  settings: "davimax.tv.settings",
} as const;
const EVENT = "davimax-tv-library";

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}
function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
  window.dispatchEvent(new Event(EVENT));
}

export const readProfiles = (): TvProfile[] => {
  const list = read<TvProfile[]>(PROFILES_KEY, []);
  // The account's first profile always exists.
  if (!list.some((p) => p.id === "main")) list.unshift(MAIN);
  return list;
};
const activeId = () => {
  const id = read<string>(ACTIVE_KEY, "main");
  return readProfiles().some((p) => p.id === id) ? id : "main";
};
/** Storage key for the active profile ("main" keeps the original keys). */
const key = (base: string, id = activeId()) => (id === "main" ? base : `${base}.${id}`);
const KEYS = {
  get progress() { return key(BASE.progress); },
  get list() { return key(BASE.list); },
  get likes() { return key(BASE.likes); },
  get settings() { return key(BASE.settings); },
};

export const readProgress = () => read<Record<string, Progress>>(KEYS.progress, {});
export const readSettings = (): TvSettings => ({ ...DEFAULT_SETTINGS, ...read<Partial<TvSettings>>(KEYS.settings, {}) });

/** Save where the viewer is in a title. Finished titles (last 3%) drop out of Continue watching. */
export function saveProgress(p: Omit<Progress, "at">) {
  const all = readProgress();
  if (p.dur > 0 && p.pos / p.dur > 0.97) delete all[p.titleId];
  else if (p.pos > 5) all[p.titleId] = { ...p, at: Date.now() };
  else return;
  write(KEYS.progress, all);
}

/** Live view of the library; every component using it updates when any of them changes it. */
export function useTvLibrary() {
  const [state, setState] = useState(() => ({
    progress: {} as Record<string, Progress>,
    list: [] as string[],
    likes: [] as string[],
    settings: DEFAULT_SETTINGS,
    profiles: [MAIN] as TvProfile[],
    active: MAIN,
    ready: false,
  }));

  useEffect(() => {
    const sync = () => {
      const profiles = readProfiles();
      const id = activeId();
      setState({
        progress: readProgress(),
        list: read<string[]>(KEYS.list, []),
        likes: read<string[]>(KEYS.likes, []),
        settings: readSettings(),
        profiles,
        active: profiles.find((p) => p.id === id) ?? profiles[0],
        ready: true,
      });
    };
    sync();
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const toggle = useCallback((key: string, id: string, on?: boolean) => {
    const cur = read<string[]>(key, []);
    const has = cur.includes(id);
    const want = on ?? !has;
    if (want === has) return;
    write(key, want ? [id, ...cur] : cur.filter((x) => x !== id));
  }, []);

  return {
    ...state,
    inList: (id: string) => state.list.includes(id),
    isLiked: (id: string) => state.likes.includes(id),
    toggleList: (id: string, on?: boolean) => toggle(KEYS.list, id, on),
    toggleLike: (id: string, on?: boolean) => toggle(KEYS.likes, id, on),
    removeProgress: (id: string) => {
      const all = readProgress();
      delete all[id];
      write(KEYS.progress, all);
    },
    clearHistory: () => write(KEYS.progress, {}),
    setSettings: (patch: Partial<TvSettings>) => write(KEYS.settings, { ...readSettings(), ...patch }),
    /** Change the active profile's name, photo or kids setting. */
    updateProfile: (id: string, patch: Partial<Omit<TvProfile, "id">>) =>
      write(PROFILES_KEY, readProfiles().map((p) => (p.id === id ? { ...p, ...patch } : p))),
    /** Add a profile if the plan allows another; returns false when the plan is full. */
    addProfile: (p: Omit<TvProfile, "id" | "tone">, max: number) => {
      const all = readProfiles();
      if (all.length >= max) return false;
      const id = Math.random().toString(36).slice(2, 9);
      write(PROFILES_KEY, [...all, { ...p, id, tone: all.length % PROFILE_TONES.length }]);
      write(ACTIVE_KEY, id);
      return true;
    },
    /** Delete a profile and everything it kept. The first profile can't be deleted. */
    removeProfile: (id: string) => {
      if (id === "main") return;
      write(PROFILES_KEY, readProfiles().filter((p) => p.id !== id));
      Object.values(BASE).forEach((b) => localStorage.removeItem(key(b, id)));
      if (activeId() === id || read<string>(ACTIVE_KEY, "main") === id) write(ACTIVE_KEY, "main");
    },
    switchProfile: (id: string) => write(ACTIVE_KEY, id),
  };
}
