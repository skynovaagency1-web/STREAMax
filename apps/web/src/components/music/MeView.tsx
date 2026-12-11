"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { formatDuration } from "@davimax/core/format";
import type { PlayableTrack } from "@/lib/music";
import { usePlan } from "../PlanProvider";
import { Cover } from "./Cover";
import { FollowButton } from "./FollowButton";
import { applyEq, loadEq, readBands } from "./HeadsetStage";
import { useMusic } from "./MusicProvider";
import { TrackList } from "./TrackList";

/*
 * The listener's personal account, laid out after the user's "web music player" reference
 * (profile + menu on the left, recommendations and charts in the middle, recent, now playing
 * and an equaliser on the right). Davimaxx sand palette and glass, every control wired to the player.
 */

type Artist = { id: string; slug: string; name: string; from: string; to: string; image?: string };
type Album = { id: string; slug: string; title: string; year: number; from: string; to: string; artist: string; image?: string; count: number };
type Curated = { id: string; slug: string; name: string; description: string; from: string; to: string; count: number };
type Tab = "home" | "playlists" | "albums" | "likes" | "following" | "settings";

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: "home", label: "Home", icon: "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" },
  { id: "playlists", label: "Playlists", icon: "M4 6h12M4 12h12M4 18h7M17 14v6m0 0a2 2 0 1 1-2-2h2" },
  { id: "albums", label: "Albums", icon: "M4 4h16v16H4zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z" },
  { id: "likes", label: "Likes", icon: "M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" },
  { id: "following", label: "Following", icon: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-6 10a6 6 0 0 1 12 0M17 11a3 3 0 1 0 0-6m4 16a5 5 0 0 0-4-5" },
  { id: "settings", label: "Settings", icon: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm7.4-3a7.4 7.4 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-2-1.2L14.5 2h-5l-.4 2.6a7 7 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6a7.4 7.4 0 0 0 0 2.4l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 2 1.2l.4 2.6h5l.4-2.6a7 7 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2z" },
];
const SLOW = /nocturne|lento|adagio|andante|largo|aria|sarabande|berceuse|romance/i;
const PROFILE_KEY = "davimax.music.profile";

function Icon({ d, className = "h-5 w-5" }: { d: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

function Heart({ id }: { id: string }) {
  const m = useMusic();
  const on = m.isLiked(id);
  return (
    <button onClick={() => m.like(id, !on)} aria-pressed={on} aria-label={on ? "Remove from likes" : "Like"} className={`grid h-8 w-8 place-items-center rounded-full transition ${on ? "text-amber" : "text-mist hover:text-white"}`}>
      <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.6">
        <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
      </svg>
    </button>
  );
}

export function MeView({
  tracks, artists, albums, curated, email, musicPremium,
}: { tracks: PlayableTrack[]; artists: Artist[]; albums: Album[]; curated: Curated[]; email: string | null; musicPremium: boolean }) {
  const m = useMusic();
  const { mode, signedIn } = usePlan();
  const [tab, setTab] = useState<Tab>("home");
  const byId = useMemo(() => new Map(tracks.map((t) => [t.id, t])), [tracks]);

  // Tab from the URL hash, so menu links and the back button work.
  useEffect(() => {
    const read = () => {
      const h = location.hash.slice(1) as Tab;
      if (TABS.some((t) => t.id === h)) setTab(h);
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);
  const open = (t: Tab) => {
    setTab(t);
    history.replaceState(null, "", t === "home" ? location.pathname : `#${t}`);
  };

  // Profile (name + photo), kept in this browser.
  const [profile, setProfile] = useState<{ name: string; photo?: string }>({ name: "" });
  const [editing, setEditing] = useState(false);
  useEffect(() => {
    try {
      const p = JSON.parse(localStorage.getItem(PROFILE_KEY) ?? "null");
      if (p) setProfile(p);
    } catch {}
  }, []);
  const saveProfile = (p: { name: string; photo?: string }) => {
    setProfile(p);
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify(p));
    } catch {}
  };
  const name = profile.name || (email ? email.split("@")[0] : "Listener");

  const liked = m.library.liked.map((id) => byId.get(id)).filter(Boolean) as PlayableTrack[];
  const recent = m.recent.map((id) => byId.get(id)).filter(Boolean) as PlayableTrack[];
  const followed = artists.filter((a) => m.library.follows.includes(a.id));
  const playable = tracks.filter((t) => t.src);
  const pick = playable.find((t) => !m.recent.includes(t.id) && m.library.follows.some((f) => artists.find((a) => a.id === f)?.slug === t.artistSlug)) ?? playable.find((t) => !m.recent.includes(t.id)) ?? playable[0];
  const mixes = [
    { name: "Mix 1", sub: "Your likes", list: liked.length ? liked : playable.slice(0, 8), from: "#8a7765", to: "#221b17" },
    { name: "Mix 2", sub: "Slow evenings", list: playable.filter((t) => SLOW.test(t.title)), from: "#bab0a7", to: "#534133" },
    { name: "Mix 3", sub: "Something new", list: playable.filter((t) => !m.recent.includes(t.id)), from: "#cdb69e", to: "#6c5d50" },
  ];
  const artistImg = (t: PlayableTrack) => t.image;

  return (
    <div className="mx-auto max-w-[1400px] px-4 pt-8 sm:px-8">
      <div className="grid gap-5 lg:grid-cols-[250px_minmax(0,1fr)_320px]">
        {/* ---------- Left: profile + menu ---------- */}
        <aside className="min-w-0 space-y-4 lg:sticky lg:top-24 lg:self-start">
          <section className="glass relative rounded-[28px] p-5 text-center">
            <button onClick={() => setEditing((v) => !v)} aria-label="Edit profile" className="absolute top-4 right-4 text-mist hover:text-white">
              <Icon d="M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4" className="h-4 w-4" />
            </button>
            <div className="mx-auto h-20 w-20 overflow-hidden rounded-full ring-2 ring-white/20" style={{ background: "linear-gradient(135deg,#cdb69e,#534133)" }}>
              {profile.photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={profile.photo} alt="" className="h-full w-full object-cover" />
              ) : (
                <span className="font-display grid h-full place-items-center text-3xl text-[#f4ebe1]">{name[0]?.toUpperCase()}</span>
              )}
            </div>
            <p className="font-display mt-3 text-xl font-semibold">{name}</p>
            {email && <p className="truncate text-xs text-mist">{email}</p>}
            <p className="mt-1 font-mono text-[10px] tracking-[0.2em] text-mist uppercase">{musicPremium ? "Music Premium" : "Free listener"}</p>
            <div className="mt-4 grid grid-cols-3 gap-1 text-center">
              {[
                [liked.length, "Likes"],
                [m.library.playlists.length, "Playlists"],
                [followed.length, "Artists"],
              ].map(([n, l]) => (
                <div key={l as string}>
                  <p className="font-display text-lg font-semibold">{n}</p>
                  <p className="text-[10px] text-mist">{l}</p>
                </div>
              ))}
            </div>
            {editing && <ProfileForm profile={{ ...profile, name }} onSave={(p) => { saveProfile(p); setEditing(false); }} />}
          </section>

          <nav aria-label="Account" className="glass rounded-[28px] p-3">
            <p className="hidden px-3 pt-1 pb-2 font-mono text-[10px] tracking-[0.25em] text-mist uppercase lg:block">General</p>
            <ul className="no-scrollbar flex gap-1 overflow-x-auto lg:block lg:space-y-1">
              {TABS.map((t) => (
                <li key={t.id} className="shrink-0">
                  <button
                    onClick={() => open(t.id)}
                    aria-current={tab === t.id ? "page" : undefined}
                    className={`liquid-press flex w-full items-center gap-2 rounded-2xl px-3 py-2.5 text-sm whitespace-nowrap transition lg:gap-3 ${tab === t.id ? "liquid font-semibold" : "text-mist hover:bg-white/5 hover:text-white"}`}
                  >
                    <Icon d={t.icon} />
                    {t.label}
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        </aside>

        {/* ---------- Middle ---------- */}
        <section className="min-w-0 space-y-6">
          {tab === "home" && (
            <>
              {pick && (
                <div className="relative overflow-hidden rounded-[28px] p-6 sm:p-8" style={{ background: `linear-gradient(120deg, ${pick.from}, ${pick.to})` }}>
                  {artistImg(pick) && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={artistImg(pick)} alt="" className="absolute top-0 right-0 h-full w-1/2 object-cover opacity-80 [mask-image:linear-gradient(90deg,transparent,#000_45%)]" />
                  )}
                  <div className="relative max-w-md text-[#f4ebe1]">
                    <p className="font-mono text-[10px] tracking-[0.3em] uppercase opacity-80">Recommended for you</p>
                    <h1 className="font-display mt-2 text-3xl leading-tight font-semibold sm:text-4xl">{pick.title}</h1>
                    <p className="mt-1 text-sm opacity-85">{pick.artistName} · {pick.albumTitle}</p>
                    <div className="mt-5 flex items-center gap-2">
                      <button onClick={() => m.playList([pick, ...playable.filter((t) => t.id !== pick.id)])} className="shine-link rounded-full px-5 py-2.5 text-sm font-semibold">
                        <span>▶&nbsp; Play</span>
                      </button>
                      <Heart id={pick.id} />
                    </div>
                  </div>
                </div>
              )}

              <div>
                <h2 className="font-display mb-3 text-2xl font-semibold">For you</h2>
                <div className="grid grid-cols-3 gap-3">
                  {mixes.map((mx) => (
                    <button key={mx.name} disabled={!mx.list.length} onClick={() => m.playList(mx.list)} className="group relative aspect-[4/5] overflow-hidden rounded-3xl text-left disabled:opacity-50 sm:aspect-square">
                      <Cover from={mx.from} to={mx.to} image={mx.list[0]?.image} className="absolute inset-0 transition duration-500 group-hover:scale-105" />
                      <span className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                      <span className="absolute inset-x-3 bottom-3 text-[#f4ebe1]">
                        <span className="font-display block text-lg font-semibold">#{mx.name}</span>
                        <span className="block text-xs opacity-80">{mx.sub} · {mx.list.length} songs</span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="glass rounded-[28px] p-4 sm:p-5">
                <div className="mb-2 flex items-center justify-between">
                  <h2 className="font-display text-2xl font-semibold">Popular on Davimaxx</h2>
                  <Link href="/music/search" className="text-xs text-mist hover:text-white">View more</Link>
                </div>
                <ol>
                  {playable.slice(0, 6).map((t, k) => {
                    const active = m.current?.id === t.id;
                    return (
                      <li key={t.id} className={`flex items-center gap-3 rounded-2xl px-2 py-2 ${active ? "bg-white/5" : ""}`}>
                        <span className="w-6 font-mono text-xs text-mist tabular-nums">{String(k + 1).padStart(2, "0")}</span>
                        <Cover from={t.from} to={t.to} image={t.image} className="h-10 w-10 shrink-0 rounded-xl" />
                        <div className="min-w-0 flex-1">
                          <p className={`truncate text-sm font-medium ${active ? "text-amber" : ""}`}>{t.title}</p>
                          <p className="truncate text-xs text-mist">{t.artistName}</p>
                        </div>
                        <button onClick={() => m.playList(playable, t.id)} aria-label={active && m.playing ? `Pause ${t.title}` : `Play ${t.title}`} className="liquid grid h-9 w-9 place-items-center rounded-full">
                          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor"><path d={active && m.playing ? "M6 5h4v14H6zm8 0h4v14h-4z" : "M8 5v14l11-7z"} /></svg>
                        </button>
                        <div className="hidden w-14 flex-col items-end sm:flex">
                          <Heart id={t.id} />
                          <span className="text-[10px] text-mist tabular-nums">{formatDuration(t.durationSec)}</span>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </div>
            </>
          )}

          {tab === "playlists" && <Playlists byId={byId} curated={curated} />}

          {tab === "albums" && (
            <div>
              <h1 className="font-display mb-4 text-3xl font-semibold">Albums</h1>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                {albums.map((a) => (
                  <Link key={a.id} href={`/music/album/${a.slug}`} className="group">
                    <Cover from={a.from} to={a.to} image={a.image} label={a.title} className="aspect-square rounded-3xl transition group-hover:-translate-y-1" />
                    <p className="mt-2 text-sm">{a.artist}</p>
                    <p className="text-xs text-mist">{a.year} · {a.count} songs</p>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {tab === "likes" && (
            <div className="glass rounded-[28px] p-5">
              <h1 className="font-display mb-3 text-3xl font-semibold">Liked songs</h1>
              {liked.length ? <TrackList tracks={liked} /> : <p className="text-sm text-mist">Tap the heart on any song to keep it here.</p>}
            </div>
          )}

          {tab === "following" && (
            <div>
              <h1 className="font-display mb-4 text-3xl font-semibold">Artists you follow</h1>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                {(followed.length ? followed : artists).map((a) => (
                  <div key={a.id} className="glass rounded-3xl p-4 text-center">
                    <Link href={`/music/artist/${a.slug}`}>
                      <Cover from={a.from} to={a.to} image={a.image} className="mx-auto h-24 w-24 rounded-full" />
                      <p className="font-display mt-3 text-lg font-semibold">{a.name}</p>
                    </Link>
                    <div className="mt-2 flex justify-center"><FollowButton artistId={a.id} /></div>
                  </div>
                ))}
              </div>
              {!followed.length && <p className="mt-4 text-sm text-mist">You don't follow anyone yet. Here are the artists on Davimaxx.</p>}
            </div>
          )}

          {tab === "settings" && <Settings signedIn={signedIn} live={mode === "live"} onReset={() => saveProfile({ name: "" })} />}
        </section>

        {/* ---------- Right: recent, now playing, equaliser ---------- */}
        <aside className="min-w-0 space-y-4 lg:sticky lg:top-24 lg:self-start">
          <section className="glass rounded-[28px] p-4">
            <h2 className="font-display mb-2 text-lg font-semibold">Recent</h2>
            {recent.length ? (
              <ul className="space-y-1">
                {recent.slice(0, 5).map((t) => (
                  <li key={t.id} className="flex items-center gap-3">
                    <button onClick={() => m.playList(recent, t.id)} className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl p-1 text-left hover:bg-white/5">
                      <Cover from={t.from} to={t.to} image={t.image} className="h-10 w-10 shrink-0 rounded-xl" />
                      <span className="min-w-0">
                        <span className="block truncate text-sm">{t.title}</span>
                        <span className="block truncate text-[11px] text-mist">{t.artistName} · {formatDuration(t.durationSec)}</span>
                      </span>
                    </button>
                    <Heart id={t.id} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-mist">Songs you play show up here.</p>
            )}
          </section>
          <NowPlaying />
        </aside>
      </div>
    </div>
  );
}

function ProfileForm({ profile, onSave }: { profile: { name: string; photo?: string }; onSave: (p: { name: string; photo?: string }) => void }) {
  const [name, setName] = useState(profile.name);
  const [photo, setPhoto] = useState(profile.photo);
  const onFile = (f?: File) => {
    if (!f) return;
    const img = new Image();
    img.onload = () => {
      // Keep it small: a 160px square, stored in this browser only.
      const c = document.createElement("canvas");
      c.width = c.height = 160;
      const g = c.getContext("2d")!;
      const s = Math.min(img.width, img.height);
      g.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 160, 160);
      setPhoto(c.toDataURL("image/jpeg", 0.85));
      URL.revokeObjectURL(img.src);
    };
    img.src = URL.createObjectURL(f);
  };
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSave({ name: name.trim(), photo }); }} className="mt-4 space-y-2 text-left">
      <label className="block text-xs text-mist">
        Display name
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} className="mt-1 w-full rounded-xl bg-white/10 px-3 py-2 text-sm text-white outline-none focus:ring-1 focus:ring-white/30" />
      </label>
      <label className="block text-xs text-mist">
        Photo
        <input type="file" accept="image/*" onChange={(e) => onFile(e.target.files?.[0])} className="mt-1 block w-full text-xs" />
      </label>
      <button className="liquid liquid-press w-full rounded-full py-2 text-sm font-semibold">Save</button>
    </form>
  );
}

function Playlists({ byId, curated }: { byId: Map<string, PlayableTrack>; curated: Curated[] }) {
  const m = useMusic();
  const [name, setName] = useState("");
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="font-display text-3xl font-semibold">Your playlists</h1>
        <form onSubmit={(e) => { e.preventDefault(); if (name.trim()) { m.createPlaylist(name.trim()); setName(""); } }} className="flex gap-2">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="New playlist name" aria-label="New playlist name" className="glass rounded-full px-4 py-2 text-sm outline-none" />
          <button className="liquid liquid-press rounded-full px-4 py-2 text-sm font-semibold">Create</button>
        </form>
      </div>
      {m.library.playlists.length ? (
        m.library.playlists.map((p) => {
          const list = p.trackIds.map((id) => byId.get(id)).filter(Boolean) as PlayableTrack[];
          return (
            <div key={p.id} className="glass rounded-[28px] p-5">
              <div className="flex items-center gap-3">
                <h2 className="font-display text-xl font-semibold">{p.name}</h2>
                <span className="text-xs text-mist">{list.length} songs</span>
                <div className="ml-auto flex gap-2">
                  {list.some((t) => t.src) && <button onClick={() => m.playList(list)} className="liquid liquid-press rounded-full px-4 py-2 text-xs font-semibold">Play</button>}
                  <button onClick={() => m.deletePlaylist(p.id)} className="rounded-full px-3 py-2 text-xs text-mist ring-1 ring-white/15 hover:text-white">Delete</button>
                </div>
              </div>
              {list.length ? <div className="mt-3"><TrackList tracks={list} /></div> : <p className="mt-2 text-sm text-mist">Add songs with the + button next to any track.</p>}
            </div>
          );
        })
      ) : (
        <p className="text-sm text-mist">No playlists yet. Name one above, then add songs with the + next to any track.</p>
      )}
      <div>
        <h2 className="font-display mb-3 text-xl font-semibold">Made by Davimaxx</h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {curated.map((c) => (
            <Link key={c.id} href={`/music/playlist/${c.slug}`} className="group">
              <Cover from={c.from} to={c.to} label={c.name} className="aspect-square rounded-3xl transition group-hover:-translate-y-1" />
              <p className="mt-2 line-clamp-2 text-xs text-mist">{c.description}</p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

function Settings({ signedIn, live, onReset }: { signedIn: boolean; live: boolean; onReset: () => void }) {
  const m = useMusic();
  const Row = ({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) => (
    <div className="flex items-center justify-between gap-4 border-b border-white/10 py-4 last:border-0">
      <div>
        <p className="font-medium">{title}</p>
        <p className="text-xs text-mist">{sub}</p>
      </div>
      {children}
    </div>
  );
  return (
    <div className="glass rounded-[28px] p-5 sm:p-6">
      <h1 className="font-display mb-2 text-3xl font-semibold">Settings</h1>
      <Row title="Now playing scenes" sub="Open the full-screen scene (dance, portrait, vinyl, liquid) when a new song starts.">
        <button role="switch" aria-checked={m.autoStage} onClick={() => m.setAutoStage(!m.autoStage)} className={`lswitch relative h-7 w-12 rounded-full transition ${m.autoStage ? "bg-sand-300" : "bg-white/15"}`}>
          <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${m.autoStage ? "left-6" : "left-1"}`} />
        </button>
      </Row>
      <Row title="Equaliser" sub="Back to flat sound.">
        <button onClick={() => { applyEq([0, 0, 0]); window.dispatchEvent(new Event("davimax-eq")); }} className="rounded-full px-4 py-2 text-xs ring-1 ring-white/20 hover:bg-white/5">Reset</button>
      </Row>
      <Row title="Listening history" sub="Clear the songs listed under Recent on this device.">
        <button onClick={() => { localStorage.removeItem("davimax.music.recent"); location.reload(); }} className="rounded-full px-4 py-2 text-xs ring-1 ring-white/20 hover:bg-white/5">Clear</button>
      </Row>
      <Row title="Profile" sub="Reset your display name and photo on this device.">
        <button onClick={onReset} className="rounded-full px-4 py-2 text-xs ring-1 ring-white/20 hover:bg-white/5">Reset</button>
      </Row>
      <Row title="Plan and billing" sub={signedIn ? "Your Davimaxx plan, Music Premium and payments." : "Sign in to keep your library on every device."}>
        <Link href={signedIn ? "/account" : live ? "/login?next=/music/me" : "/music/premium"} className="liquid liquid-press rounded-full px-4 py-2 text-xs font-semibold">
          {signedIn ? "Manage" : live ? "Sign in" : "See Premium"}
        </Link>
      </Row>
      {signedIn && (
        <Row title="Parental controls" sub="Hide titles above an age rating, with a PIN.">
          <Link href="/account/parental" className="rounded-full px-4 py-2 text-xs ring-1 ring-white/20 hover:bg-white/5">Open</Link>
        </Row>
      )}
    </div>
  );
}

/** Now playing card with seek, controls, volume and a live three-band equaliser. */
function NowPlaying() {
  const m = useMusic();
  const t = m.current;
  const [eq, setEq] = useState<[number, number, number]>([0, 0, 0]);
  const bars = useRef<(HTMLSpanElement | null)[]>([]);
  useEffect(() => {
    const sync = () => setEq(loadEq());
    sync();
    window.addEventListener("davimax-eq", sync);
    return () => window.removeEventListener("davimax-eq", sync);
  }, []);
  // Live levels glow behind each slider.
  useEffect(() => {
    let raf = 0;
    const lv = [0, 0, 0, 0];
    const loop = () => {
      const b = m.playing ? readBands() : null;
      const target = b ? [b[0], b[1], b[2], (b[0] + b[1] + b[2]) / 3] : m.playing ? [0.5 + 0.3 * Math.sin(performance.now() / 300), 0.4, 0.3, 0.45] : [0, 0, 0, 0];
      bars.current.forEach((el, i) => {
        lv[i] += (target[i] - lv[i]) * 0.2;
        if (el) el.style.transform = `scaleY(${Math.max(0.04, lv[i])})`;
      });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [m.playing]);

  const setBand = (i: number, v: number) => {
    const next = [...eq] as [number, number, number];
    next[i] = v;
    setEq(next);
    applyEq(next);
  };
  const sliders: { label: string; value: number; min: number; max: number; on: (v: number) => void; fmt: (v: number) => string }[] = [
    { label: "Bass", value: eq[0], min: -12, max: 12, on: (v) => setBand(0, v), fmt: (v) => `${v > 0 ? "+" : ""}${v}` },
    { label: "Mid", value: eq[1], min: -12, max: 12, on: (v) => setBand(1, v), fmt: (v) => `${v > 0 ? "+" : ""}${v}` },
    { label: "Treble", value: eq[2], min: -12, max: 12, on: (v) => setBand(2, v), fmt: (v) => `${v > 0 ? "+" : ""}${v}` },
    { label: "Volume", value: Math.round(m.volume * 100), min: 0, max: 100, on: (v) => m.setVolume(v / 100), fmt: (v) => `${v}%` },
  ];

  return (
    <section className="glass rounded-[28px] p-4">
      <h2 className="font-display mb-3 text-lg font-semibold">Now playing</h2>
      {t ? (
        <>
          <button onClick={m.openStage} className="group relative block w-full overflow-hidden rounded-3xl" aria-label="Open the Now playing scene">
            <Cover from={t.from} to={t.to} image={t.image} className="aspect-square w-full transition duration-500 group-hover:scale-105" />
            <span className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
            <span className="absolute inset-x-4 bottom-4 text-left text-[#f4ebe1]">
              <span className="font-display block truncate text-xl font-semibold">{t.title}</span>
              <span className="block truncate text-xs opacity-85">{t.artistName}</span>
            </span>
          </button>
          <input
            type="range" min={0} max={m.duration || 1} step={0.5} value={m.position}
            onChange={(e) => m.seek(Number(e.target.value))} aria-label="Seek"
            className="mt-3 w-full accent-[#cdb69e]"
          />
          <div className="flex justify-between text-[10px] text-mist tabular-nums">
            <span>{formatDuration(Math.floor(m.position))}</span>
            <span>{formatDuration(Math.floor(m.duration))}</span>
          </div>
          <div className="mt-2 flex items-center justify-center gap-4">
            <button onClick={m.prev} aria-label="Previous" className="text-mist hover:text-white"><Icon d="M19 20L9 12l10-8v16zM5 19V5" /></button>
            <button onClick={m.toggle} aria-label={m.playing ? "Pause" : "Play"} className="liquid liquid-press grid h-12 w-12 place-items-center rounded-full">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor"><path d={m.playing ? "M6 5h4v14H6zm8 0h4v14h-4z" : "M8 5v14l11-7z"} /></svg>
            </button>
            <button onClick={m.next} aria-label="Next" className="text-mist hover:text-white"><Icon d="M5 4l10 8-10 8V4zM19 5v14" /></button>
            <Heart id={t.id} />
          </div>
        </>
      ) : (
        <p className="text-sm text-mist">Nothing playing. Pick a song to start.</p>
      )}

      {/* Equaliser + volume: four vertical sliders over live level bars */}
      <div className="mt-4 grid grid-cols-4 gap-3">
        {sliders.map((s, i) => (
          <label key={s.label} className="flex flex-col items-center gap-2">
            <span className="font-mono text-[10px] text-mist tabular-nums">{s.fmt(s.value)}</span>
            <span className="relative h-32 w-9 overflow-hidden rounded-full bg-white/10">
              <span ref={(el) => { bars.current[i] = el; }} aria-hidden className="absolute inset-x-0 bottom-0 h-full origin-bottom rounded-full bg-gradient-to-t from-[#8a7765] to-[#e8d9c6] opacity-70" style={{ transform: "scaleY(0.04)" }} />
              <input
                type="range" min={s.min} max={s.max} value={s.value} onChange={(e) => s.on(Number(e.target.value))} aria-label={s.label}
                className="absolute top-1/2 left-1/2 w-32 -translate-x-1/2 -translate-y-1/2 -rotate-90 accent-[#f4ebe1]"
              />
            </span>
            <span className="text-[10px] text-mist">{s.label}</span>
          </label>
        ))}
      </div>
    </section>
  );
}
