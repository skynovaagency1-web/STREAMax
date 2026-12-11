"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { Title } from "@davimax/core";
import { PROFILE_TONES, useTvLibrary, type Progress, type Quality, type TvProfile, type TvSettings } from "@/lib/tvLibrary";
import { usePlan } from "../PlanProvider";
import { KeyArt } from "../KeyArt";
import { RatingBadge } from "../Badges";

/*
 * The TV viewer's personal account, the twin of the Music listener page (/music/me):
 * profile + menu on the left, the viewer's films and series in the middle,
 * plan, rentals and quick settings on the right. Davimaxx sand palette and glass.
 * Library and settings live in this browser until Supabase is connected.
 */

export type Owned = { titleId: string; kind: "rent" | "buy"; at: string; expiresAt: string | null; expired: boolean };
type PlanInfo = { id: string; name: string; ads: boolean; maxQuality: string; screens: number; profiles: number };
type Tab = "home" | "list" | "rentals" | "likes" | "history" | "profiles" | "settings";

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: "home", label: "Home", icon: "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" },
  { id: "list", label: "My list", icon: "M12 5v14M5 12h14" },
  { id: "rentals", label: "Rentals & purchases", icon: "M3 7h18v13H3zM3 7l3-4h12l3 4M9 12h6" },
  { id: "likes", label: "Likes", icon: "M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" },
  { id: "history", label: "History", icon: "M12 7v5l3 2M3.5 12a8.5 8.5 0 1 0 2.5-6M3 4v4h4" },
  { id: "profiles", label: "Profiles", icon: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-6 10a6 6 0 0 1 12 0M17 11a3 3 0 1 0 0-6m4 16a5 5 0 0 0-4-5" },
  { id: "settings", label: "Settings", icon: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm7.4-3a7.4 7.4 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-2-1.2L14.5 2h-5l-.4 2.6a7 7 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6a7.4 7.4 0 0 0 0 2.4l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 2 1.2l.4 2.6h5l.4-2.6a7 7 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2z" },
];

function Icon({ d, className = "h-5 w-5" }: { d: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

const KIDS_OK = new Set(["TP", "10"]);

function Avatar({ p, fallback, className = "h-20 w-20 text-3xl" }: { p: TvProfile; fallback: string; className?: string }) {
  const [a, b] = PROFILE_TONES[p.tone % PROFILE_TONES.length];
  return (
    <span className={`relative grid shrink-0 place-items-center overflow-hidden rounded-full ring-2 ring-white/20 ${className}`} style={{ background: `linear-gradient(135deg,${a},${b})` }}>
      {p.photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={p.photo} alt="" className="h-full w-full object-cover" />
      ) : (
        <span className="font-display text-[#f4ebe1]">{(p.name || fallback)[0]?.toUpperCase()}</span>
      )}
      {p.kids && <span className="absolute inset-x-0 bottom-0 bg-black/55 text-center font-mono text-[8px] tracking-widest text-[#f4ebe1] uppercase">Kids</span>}
    </span>
  );
}

const watchHref = (t: Title, p?: Progress) => (p?.s ? `/watch/${t.slug}?s=${p.s}&e=${p.e}` : `/watch/${t.slug}`);
const length = (t: Title) =>
  t.kind === "movie"
    ? `${Math.floor((t.durationMin ?? 0) / 60)}h ${String((t.durationMin ?? 0) % 60).padStart(2, "0")}`
    : `${t.seasons?.length ?? 0} season${(t.seasons?.length ?? 0) === 1 ? "" : "s"}`;
const minsLeft = (p: Progress) => Math.max(1, Math.round((p.dur - p.pos) / 60));
const ago = (ms: number) => {
  const m = Math.round((Date.now() - ms) / 60000);
  if (m < 60) return `${m || 1} min ago`;
  const h = Math.round(m / 60);
  return h < 24 ? `${h} h ago` : `${Math.round(h / 24)} d ago`;
};
function timeLeft(iso: string) {
  const ms = new Date(iso).getTime() - Date.now();
  if (ms <= 0) return "Expired";
  const h = Math.floor(ms / 3600000);
  return h >= 1 ? `${h} h left` : `${Math.max(1, Math.round(ms / 60000))} min left`;
}

/** A poster tile with a link to the title page. */
function Poster({ t, children }: { t: Title; children?: React.ReactNode }) {
  return (
    <div className="group min-w-0">
      <Link href={`/title/${t.slug}`} className="block">
        <KeyArt title={t} className="aspect-[2/3] rounded-3xl ring-1 ring-white/10 transition duration-300 group-hover:-translate-y-1" />
      </Link>
      <div className="mt-2 flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{t.name}</p>
          <p className="truncate text-xs text-mist">{t.year} · {length(t)}</p>
        </div>
        {children}
      </div>
    </div>
  );
}

export function MyTvView({
  titles, owned, email, plan, parentalLimit,
}: { titles: Title[]; owned: Owned[]; email: string | null; plan: PlanInfo; parentalLimit: string | null }) {
  const lib = useTvLibrary();
  const { mode, signedIn } = usePlan();
  const [tab, setTab] = useState<Tab>("home");
  // A kids profile only sees titles rated Tous publics or -10.
  const kids = Boolean(lib.active.kids);
  const visible = useMemo(() => (kids ? titles.filter((t) => KIDS_OK.has(t.rating)) : titles), [titles, kids]);
  const byId = useMemo(() => new Map(visible.map((t) => [t.id, t])), [visible]);
  // Profiles beyond what the plan allows (after a downgrade) are locked.
  const allowed = lib.profiles.slice(0, plan.profiles);
  useEffect(() => {
    if (lib.ready && !allowed.some((p) => p.id === lib.active.id)) lib.switchProfile("main");
  }, [lib.ready, lib.active.id, allowed.length]); // eslint-disable-line react-hooks/exhaustive-deps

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
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const [editing, setEditing] = useState(false);
  const fallbackName = email ? email.split("@")[0] : "Viewer";
  const name = lib.active.name || fallbackName;

  const watching = Object.values(lib.progress)
    .sort((a, b) => b.at - a.at)
    .map((p) => ({ p, t: byId.get(p.titleId) }))
    .filter((x): x is { p: Progress; t: Title } => Boolean(x.t));
  const list = lib.list.map((id) => byId.get(id)).filter(Boolean) as Title[];
  const liked = lib.likes.map((id) => byId.get(id)).filter(Boolean) as Title[];
  const ownedTitles = owned.map((o) => ({ o, t: byId.get(o.titleId) })).filter((x): x is { o: Owned; t: Title } => Boolean(x.t));
  const activeRentals = ownedTitles.filter((x) => x.o.kind === "rent" && !x.o.expired);

  // Picks: titles with real artwork, sharing a genre with what the viewer watched, liked or saved.
  const real = visible.filter((t) => t.artwork.poster);
  const tasteGenres = new Set([...watching.map((x) => x.t), ...list, ...liked].flatMap((t) => t.genres));
  const seen = new Set([...watching.map((x) => x.t.id), ...lib.list]);
  const picks = (tasteGenres.size ? real.filter((t) => !seen.has(t.id) && t.genres.some((g) => tasteGenres.has(g))) : [])
    .concat(real.filter((t) => !seen.has(t.id)))
    .filter((t, k, a) => a.findIndex((x) => x.id === t.id) === k);
  const hero = watching[0] ?? (picks[0] ? { t: picks[0], p: undefined } : undefined);

  return (
    <div className="mx-auto max-w-[1400px] px-4 pt-8 sm:px-8">
      <div className="grid gap-5 lg:grid-cols-[250px_minmax(0,1fr)_320px]">
        {/* ---------- Left: profile + menu ---------- */}
        <aside className="min-w-0 space-y-4 lg:sticky lg:top-24 lg:self-start">
          <section className="glass relative rounded-[28px] p-5 text-center">
            <button onClick={() => setEditing((v) => !v)} aria-label="Edit profile" className="absolute top-4 right-4 text-mist hover:text-white">
              <Icon d="M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4" className="h-4 w-4" />
            </button>
            <div className="flex justify-center"><Avatar p={lib.active} fallback={fallbackName} /></div>
            <p className="font-display mt-3 text-xl font-semibold">{name}</p>
            {email && <p className="truncate text-xs text-mist">{email}</p>}
            <p className="mt-1 font-mono text-[10px] tracking-[0.2em] text-mist uppercase">{plan.name} plan</p>
            <div className="mt-4 grid grid-cols-3 gap-1 text-center">
              {[
                [watching.length, "Watching"],
                [list.length, "My list"],
                [ownedTitles.length, "Owned"],
              ].map(([n, l]) => (
                <div key={l as string}>
                  <p className="font-display text-lg font-semibold">{n}</p>
                  <p className="text-[10px] text-mist">{l}</p>
                </div>
              ))}
            </div>
            {editing && (
              <ProfileForm
                profile={{ ...lib.active, name }}
                onSave={(p) => { lib.updateProfile(lib.active.id, p); setEditing(false); }}
              />
            )}
            {/* Who's watching: switch profile */}
            <div className="mt-4 border-t border-white/10 pt-3">
              <p className="mb-2 font-mono text-[10px] tracking-[0.2em] text-mist uppercase">Who's watching</p>
              <div className="flex flex-wrap justify-center gap-2">
                {allowed.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => lib.switchProfile(p.id)}
                    aria-label={`Switch to ${p.name || fallbackName}`}
                    aria-pressed={p.id === lib.active.id}
                    title={p.name || fallbackName}
                    className={`rounded-full transition ${p.id === lib.active.id ? "ring-2 ring-[#cdb69e] ring-offset-2 ring-offset-transparent" : "opacity-70 hover:opacity-100"}`}
                  >
                    <Avatar p={p} fallback={fallbackName} className="h-9 w-9 text-sm" />
                  </button>
                ))}
                <button onClick={() => open("profiles")} aria-label="Manage profiles" className="grid h-9 w-9 place-items-center rounded-full text-mist ring-1 ring-white/20 hover:text-white">
                  <Icon d="M12 5v14M5 12h14" className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-2 text-[10px] text-mist">{lib.profiles.length} of {plan.profiles} profile{plan.profiles > 1 ? "s" : ""} on {plan.name}</p>
            </div>
          </section>

          <nav aria-label="My TV" className="glass rounded-[28px] p-3">
            <p className="hidden px-3 pt-1 pb-2 font-mono text-[10px] tracking-[0.25em] text-mist uppercase lg:block">My TV</p>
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
              {kids && <p className="glass rounded-2xl px-4 py-2 text-xs text-mist">Kids profile: only films and series rated Tous publics or -10 are shown here.</p>}
              {hero && (
                <div className="relative overflow-hidden rounded-[28px] ring-1 ring-white/10">
                  <KeyArt title={hero.t} variant="backdrop" className="absolute inset-0" />
                  <span className="absolute inset-0 bg-gradient-to-r from-[#0a0908] via-[#0a0908]/75 to-transparent" />
                  <div className="relative max-w-md p-6 text-[#f4ebe1] sm:p-8">
                    <p className="font-mono text-[10px] tracking-[0.3em] uppercase opacity-80">{hero.p ? "Pick up where you left off" : "Recommended for you"}</p>
                    <h1 className="font-display mt-2 text-3xl leading-tight font-semibold sm:text-4xl">{hero.t.name}</h1>
                    <p className="mt-1 text-sm opacity-85">
                      {hero.p?.s ? `Season ${hero.p.s} · Episode ${hero.p.e} · ` : ""}
                      {hero.p ? `${minsLeft(hero.p)} min left` : `${hero.t.year} · ${hero.t.genres.join(" · ")}`}
                    </p>
                    {hero.p && <Bar p={hero.p} className="mt-4 max-w-xs" />}
                    <div className="mt-5 flex items-center gap-2">
                      <Link href={watchHref(hero.t, hero.p)} className="shine-link rounded-full px-5 py-2.5 text-sm font-semibold">
                        <span>▶&nbsp; {hero.p ? "Resume" : "Play"}</span>
                      </Link>
                      <ListToggle id={hero.t.id} />
                    </div>
                  </div>
                </div>
              )}

              <Shelf title="Continue watching" more={watching.length > 3 ? () => open("history") : undefined}>
                {watching.length ? (
                  <div className="grid gap-3 sm:grid-cols-3">
                    {watching.slice(0, 3).map(({ p, t }) => <Resume key={t.id} t={t} p={p} onRemove={() => lib.removeProgress(t.id)} />)}
                  </div>
                ) : (
                  <Empty>Start a film or an episode and it shows up here, ready to resume.</Empty>
                )}
              </Shelf>

              <Shelf title="My list" more={list.length > 4 ? () => open("list") : undefined}>
                {list.length ? (
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                    {list.slice(0, 4).map((t) => <Poster key={t.id} t={t}><ListToggle id={t.id} small /></Poster>)}
                  </div>
                ) : (
                  <Empty>Tap “My list” on any film or series to save it for later.</Empty>
                )}
              </Shelf>

              {activeRentals.length > 0 && (
                <Shelf title="Your rentals" more={() => open("rentals")}>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {activeRentals.slice(0, 2).map(({ o, t }) => <OwnedRow key={o.titleId + o.at} o={o} t={t} />)}
                  </div>
                </Shelf>
              )}

              <Shelf title="Because you watch on Davimaxx">
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  {picks.slice(0, 8).map((t) => <Poster key={t.id} t={t}><ListToggle id={t.id} small /></Poster>)}
                </div>
              </Shelf>
            </>
          )}

          {tab === "list" && (
            <div>
              <h1 className="font-display mb-4 text-3xl font-semibold">My list</h1>
              {list.length ? (
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  {list.map((t) => <Poster key={t.id} t={t}><ListToggle id={t.id} small /></Poster>)}
                </div>
              ) : (
                <Empty>Nothing saved yet. Tap “My list” on any title page, or the + under a poster.</Empty>
              )}
            </div>
          )}

          {tab === "rentals" && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-3xl font-semibold">Rentals & purchases</h1>
                <p className="mt-1 text-sm text-mist">Rentals play for 48 hours from payment. Bought titles stay yours.</p>
              </div>
              {ownedTitles.length ? (
                <>
                  {(["rent", "buy"] as const).map((k) => {
                    const rows = ownedTitles.filter((x) => x.o.kind === k);
                    return rows.length ? (
                      <div key={k} className="glass rounded-[28px] p-4 sm:p-5">
                        <h2 className="font-display mb-3 text-xl font-semibold">{k === "rent" ? "Rented" : "Bought"}</h2>
                        <div className="grid gap-3 sm:grid-cols-2">
                          {rows.map(({ o, t }) => <OwnedRow key={o.titleId + o.at} o={o} t={t} />)}
                        </div>
                      </div>
                    ) : null;
                  })}
                </>
              ) : (
                <Empty>
                  No rentals or purchases yet. Some films can be rented for 48 hours or bought,{" "}
                  <Link href="/browse/movies" className="underline hover:text-white">browse films</Link>.
                </Empty>
              )}
            </div>
          )}

          {tab === "likes" && (
            <div>
              <h1 className="font-display mb-4 text-3xl font-semibold">Likes</h1>
              {liked.length ? (
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  {liked.map((t) => (
                    <Poster key={t.id} t={t}>
                      <button onClick={() => lib.toggleLike(t.id, false)} aria-label={`Unlike ${t.name}`} className="text-amber">
                        <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="currentColor"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" /></svg>
                      </button>
                    </Poster>
                  ))}
                </div>
              ) : (
                <Empty>Tap the heart on a title page to keep the films and series you loved here.</Empty>
              )}
            </div>
          )}

          {tab === "history" && (
            <div className="glass rounded-[28px] p-4 sm:p-5">
              <div className="mb-3 flex items-center justify-between">
                <h1 className="font-display text-3xl font-semibold">History</h1>
                {watching.length > 0 && (
                  <button onClick={lib.clearHistory} className="rounded-full px-4 py-2 text-xs ring-1 ring-white/20 hover:bg-white/5">Clear all</button>
                )}
              </div>
              {watching.length ? (
                <ul className="divide-y divide-white/10">
                  {watching.map(({ p, t }) => (
                    <li key={t.id} className="flex items-center gap-3 py-3">
                      <KeyArt title={t} variant="backdrop" showName={false} className="aspect-video w-28 shrink-0 rounded-xl" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{t.name}</p>
                        <p className="truncate text-xs text-mist">{p.s ? `S${p.s} E${p.e} · ` : ""}{minsLeft(p)} min left · {ago(p.at)}</p>
                        <Bar p={p} className="mt-2 max-w-[220px]" />
                      </div>
                      <Link href={watchHref(t, p)} aria-label={`Resume ${t.name}`} className="liquid liquid-press grid h-10 w-10 place-items-center rounded-full">
                        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
                      </Link>
                      <button onClick={() => lib.removeProgress(t.id)} aria-label={`Remove ${t.name} from history`} className="text-mist hover:text-white">
                        <Icon d="M6 6l12 12M18 6L6 18" className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <Empty>Nothing watched on this device yet.</Empty>
              )}
            </div>
          )}

          {tab === "profiles" && (
            <Profiles
              profiles={lib.profiles}
              activeId={lib.active.id}
              max={plan.profiles}
              planName={plan.name}
              fallback={fallbackName}
              signedIn={signedIn}
              lib={lib}
            />
          )}

          {tab === "settings" && (
            <Settings
              settings={lib.settings}
              set={lib.setSettings}
              plan={plan}
              signedIn={signedIn}
              live={mode === "live"}
              parentalLimit={parentalLimit}
              onReset={() => lib.updateProfile(lib.active.id, { name: "", photo: undefined })}
            />
          )}
        </section>

        {/* ---------- Right: plan, rentals, quick settings ---------- */}
        <aside className="min-w-0 space-y-4 lg:sticky lg:top-24 lg:self-start">
          <section className="glass rounded-[28px] p-5">
            <p className="font-mono text-[10px] tracking-[0.25em] text-mist uppercase">Your plan</p>
            <p className="font-display mt-1 text-3xl font-semibold">{plan.name}</p>
            <p className="mt-1 text-sm text-mist">
              {plan.ads ? "With ads" : "No ads"} · {plan.maxQuality} · {plan.screens} screen{plan.screens > 1 ? "s" : ""}
            </p>
            <div className="mt-4 flex gap-2">
              <Link href={signedIn ? "/account" : "/plans"} className="liquid liquid-press flex-1 rounded-full py-2 text-center text-xs font-semibold">
                {signedIn ? "Manage plan" : plan.id === "free" ? "Go ad-free" : "Change plan"}
              </Link>
              <Link href="/account/parental" className="flex-1 rounded-full py-2 text-center text-xs ring-1 ring-white/20 hover:bg-white/5">
                Parental
              </Link>
            </div>
            {parentalLimit && <p className="mt-3 text-[11px] text-mist">Parental limit on: {parentalLimit}</p>}
          </section>

          <section className="glass rounded-[28px] p-4">
            <h2 className="font-display mb-2 text-lg font-semibold">Rentals</h2>
            {activeRentals.length ? (
              <ul className="space-y-2">
                {activeRentals.slice(0, 4).map(({ o, t }) => (
                  <li key={o.titleId + o.at}>
                    <Link href={`/watch/${t.slug}`} className="flex items-center gap-3 rounded-2xl p-1 hover:bg-white/5">
                      <KeyArt title={t} showName={false} className="h-14 w-10 shrink-0 rounded-lg" />
                      <span className="min-w-0">
                        <span className="block truncate text-sm">{t.name}</span>
                        <span className="block text-[11px] text-amber">{timeLeft(o.expiresAt!)}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-mist">No active rentals.</p>
            )}
          </section>

          <section className="glass rounded-[28px] p-4">
            <h2 className="font-display mb-1 text-lg font-semibold">Quick settings</h2>
            <Toggle label="Subtitles" on={lib.settings.subtitles} set={(v) => lib.setSettings({ subtitles: v })} />
            <Toggle label="Autoplay next episode" on={lib.settings.autoplayNext} set={(v) => lib.setSettings({ autoplayNext: v })} />
            <Toggle label="Data saver" on={lib.settings.dataSaver} set={(v) => lib.setSettings({ dataSaver: v })} />
            <button onClick={() => open("settings")} className="mt-2 text-xs text-mist underline hover:text-white">All settings</button>
          </section>
        </aside>
      </div>
    </div>
  );
}

function Shelf({ title, more, children }: { title: string; more?: () => void; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-display text-2xl font-semibold">{title}</h2>
        {more && <button onClick={more} className="text-xs text-mist hover:text-white">View all</button>}
      </div>
      {children}
    </div>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="glass rounded-3xl px-5 py-6 text-sm text-mist">{children}</p>;
}

function Bar({ p, className = "" }: { p: Progress; className?: string }) {
  return (
    <span className={`block h-1 overflow-hidden rounded-full bg-white/15 ${className}`}>
      <span className="block h-full rounded-full bg-[#cdb69e]" style={{ width: `${Math.min(100, (p.pos / p.dur) * 100)}%` }} />
    </span>
  );
}

function Resume({ t, p, onRemove }: { t: Title; p: Progress; onRemove: () => void }) {
  return (
    <div className="group relative">
      <Link href={watchHref(t, p)} className="block overflow-hidden rounded-3xl ring-1 ring-white/10">
        <KeyArt title={t} variant="backdrop" showName={false} className="aspect-video transition duration-500 group-hover:scale-105" />
        <span className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
        <span className="absolute inset-x-3 bottom-3 text-[#f4ebe1]">
          <span className="block truncate text-sm font-semibold">{t.name}</span>
          <span className="block truncate text-[11px] opacity-80">{p.s ? `S${p.s} E${p.e} · ` : ""}{minsLeft(p)} min left</span>
          <Bar p={p} className="mt-2" />
        </span>
        <span className="liquid absolute top-1/2 left-1/2 grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full opacity-0 transition group-hover:opacity-100">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
        </span>
      </Link>
      <button onClick={onRemove} aria-label={`Remove ${t.name} from Continue watching`} className="absolute top-2 right-2 grid h-7 w-7 place-items-center rounded-full bg-black/50 text-white opacity-0 ring-1 ring-white/20 transition group-hover:opacity-100 focus:opacity-100">
        <Icon d="M6 6l12 12M18 6L6 18" className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

function OwnedRow({ o, t }: { o: Owned; t: Title }) {
  return (
    <Link href={o.expired ? `/title/${t.slug}` : `/watch/${t.slug}`} className="flex items-center gap-3 rounded-2xl bg-white/5 p-2 hover:bg-white/10">
      <KeyArt title={t} showName={false} className="h-20 w-14 shrink-0 rounded-xl" />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{t.name}</span>
        <span className="mt-0.5 flex items-center gap-2 text-xs text-mist">
          <RatingBadge rating={t.rating} /> {t.year}
        </span>
        <span className={`mt-1 block text-xs ${o.kind === "buy" ? "text-mist" : o.expired ? "text-mist" : "text-amber"}`}>
          {o.kind === "buy" ? `Bought ${new Date(o.at).toLocaleDateString("fr-FR")}` : o.expired ? "Rental ended" : timeLeft(o.expiresAt!)}
        </span>
      </span>
      <span className="liquid grid h-9 w-9 shrink-0 place-items-center rounded-full">
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
      </span>
    </Link>
  );
}

function ListToggle({ id, small }: { id: string; small?: boolean }) {
  const lib = useTvLibrary();
  const on = lib.inList(id);
  return (
    <button
      onClick={() => lib.toggleList(id)}
      aria-pressed={on}
      aria-label={on ? "Remove from My list" : "Add to My list"}
      className={`liquid liquid-press grid shrink-0 place-items-center rounded-full ${small ? "h-7 w-7" : "h-10 w-10"}`}
    >
      <Icon d={on ? "M5 12l5 5 9-10" : "M12 5v14M5 12h14"} className={small ? "h-3.5 w-3.5" : "h-4 w-4"} />
    </button>
  );
}

function Toggle({ label, on, set, sub }: { label: string; on: boolean; set: (v: boolean) => void; sub?: string }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-white/10 py-3 last:border-0">
      <div>
        <p className="text-sm font-medium">{label}</p>
        {sub && <p className="text-xs text-mist">{sub}</p>}
      </div>
      <button role="switch" aria-checked={on} aria-label={label} onClick={() => set(!on)} className={`lswitch relative h-7 w-12 shrink-0 rounded-full transition ${on ? "bg-sand-300" : "bg-white/15"}`}>
        <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? "left-6" : "left-1"}`} />
      </button>
    </div>
  );
}

function Choice<T extends string>({ value, options, set, label }: { value: T; options: { v: T; l: string; off?: boolean }[]; set: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1 rounded-full bg-white/5 p-1">
      {options.map((o) => (
        <button
          key={o.v}
          role="radio"
          aria-checked={value === o.v}
          disabled={o.off}
          onClick={() => set(o.v)}
          className={`rounded-full px-3 py-1.5 text-xs transition disabled:opacity-35 ${value === o.v ? "liquid font-semibold" : "text-mist hover:text-white"}`}
        >
          {o.l}
        </button>
      ))}
    </div>
  );
}

function Settings({
  settings: s, set, plan, signedIn, live, parentalLimit, onReset,
}: {
  settings: TvSettings; set: (p: Partial<TvSettings>) => void; plan: PlanInfo; signedIn: boolean; live: boolean; parentalLimit: string | null; onReset: () => void;
}) {
  const max = plan.maxQuality.startsWith("4K") ? 3 : plan.maxQuality === "1080p" ? 2 : 1;
  const qualities: { v: Quality; l: string; off?: boolean }[] = [
    { v: "auto", l: "Auto" },
    { v: "720p", l: "720p" },
    { v: "1080p", l: "1080p", off: max < 2 },
    { v: "4K", l: "4K", off: max < 3 },
  ];
  const Row = ({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) => (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 py-4 last:border-0">
      <div className="min-w-0">
        <p className="font-medium">{title}</p>
        <p className="text-xs text-mist">{sub}</p>
      </div>
      {children}
    </div>
  );
  return (
    <div className="space-y-5">
      <div className="glass rounded-[28px] p-5 sm:p-6">
        <h1 className="font-display mb-1 text-3xl font-semibold">Playback</h1>
        <Toggle label="Autoplay next episode" sub="When an episode ends, the next one starts by itself." on={s.autoplayNext} set={(v) => set({ autoplayNext: v })} />
        <Toggle label="Autoplay previews" sub="Play trailers while you browse." on={s.autoplayPreviews} set={(v) => set({ autoplayPreviews: v })} />
        <Row title="Video quality" sub={`Your ${plan.name} plan goes up to ${plan.maxQuality}.`}>
          <Choice label="Video quality" value={s.quality} options={qualities} set={(v) => set({ quality: v })} />
        </Row>
        <Toggle label="Data saver" sub="Keeps video at 480p on mobile data." on={s.dataSaver} set={(v) => set({ dataSaver: v })} />
      </div>

      <div className="glass rounded-[28px] p-5 sm:p-6">
        <h2 className="font-display mb-1 text-3xl font-semibold">Subtitles</h2>
        <Toggle label="Show subtitles" sub="Turned on whenever a film or episode has them." on={s.subtitles} set={(v) => set({ subtitles: v })} />
        <Row title="Language" sub="Preferred subtitle language.">
          <Choice label="Subtitle language" value={s.subtitleLang} options={[{ v: "fr", l: "Français" }, { v: "en", l: "English" }]} set={(v) => set({ subtitleLang: v })} />
        </Row>
        <Row title="Size" sub="Text size on screen.">
          <Choice label="Subtitle size" value={s.subtitleSize} options={[{ v: "small", l: "Small" }, { v: "medium", l: "Medium" }, { v: "large", l: "Large" }]} set={(v) => set({ subtitleSize: v })} />
        </Row>
        <p className={`mt-3 rounded-2xl bg-black/40 px-4 py-3 text-center ${s.subtitleSize === "small" ? "text-sm" : s.subtitleSize === "large" ? "text-xl" : "text-base"}`}>
          {s.subtitleLang === "fr" ? "« Voici à quoi ressemblent vos sous-titres. »" : "“This is how your subtitles will look.”"}
        </p>
      </div>

      <div className="glass rounded-[28px] p-5 sm:p-6">
        <h2 className="font-display mb-1 text-3xl font-semibold">Account</h2>
        <Row title="Plan and billing" sub={signedIn ? "Your Davimaxx plan and payments." : "See the plans and go ad-free."}>
          <Link href={signedIn ? "/account" : "/plans"} className="liquid liquid-press rounded-full px-4 py-2 text-xs font-semibold">{signedIn ? "Manage" : "See plans"}</Link>
        </Row>
        <Row title="Parental controls" sub={parentalLimit ? `On: ${parentalLimit}.` : "Hide titles above an age rating, with a PIN."}>
          <Link href="/account/parental" className="rounded-full px-4 py-2 text-xs ring-1 ring-white/20 hover:bg-white/5">Open</Link>
        </Row>
        {live && !signedIn && (
          <Row title="Sign in" sub="Keep your list and progress on every device.">
            <Link href="/login?next=/me" className="rounded-full px-4 py-2 text-xs ring-1 ring-white/20 hover:bg-white/5">Sign in</Link>
          </Row>
        )}
        <Row title="Profile" sub="Reset your display name and photo on this device.">
          <button onClick={onReset} className="rounded-full px-4 py-2 text-xs ring-1 ring-white/20 hover:bg-white/5">Reset</button>
        </Row>
      </div>
    </div>
  );
}

type Lib = ReturnType<typeof useTvLibrary>;

/** Add, rename, switch and delete profiles. How many depends on the plan. */
function Profiles({
  profiles, activeId, max, planName, fallback, signedIn, lib,
}: { profiles: TvProfile[]; activeId: string; max: number; planName: string; fallback: string; signedIn: boolean; lib: Lib }) {
  const [adding, setAdding] = useState(false);
  const [edit, setEdit] = useState<string | null>(null);
  const full = profiles.length >= max;
  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-3xl font-semibold">Profiles</h1>
        <p className="mt-1 text-sm text-mist">
          Each person gets their own list, progress, likes and settings. Your {planName} plan includes {max} profile{max > 1 ? "s" : ""}.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {profiles.map((p, k) => {
          const locked = k >= max;
          return (
            <div key={p.id} className={`glass rounded-3xl p-4 text-center ${locked ? "opacity-50" : ""}`}>
              <button disabled={locked} onClick={() => lib.switchProfile(p.id)} className="mx-auto block" aria-label={`Switch to ${p.name || fallback}`}>
                <Avatar p={p} fallback={fallback} className={`mx-auto h-20 w-20 text-3xl ${p.id === activeId ? "ring-[#cdb69e]" : ""}`} />
              </button>
              <p className="font-display mt-3 truncate text-lg font-semibold">{p.name || fallback}</p>
              <p className="text-[11px] text-mist">{locked ? "Locked: upgrade to use" : p.id === activeId ? "Watching now" : p.kids ? "Kids" : p.id === "main" ? "Account owner" : "Profile"}</p>
              {!locked && (
                <div className="mt-3 flex justify-center gap-2">
                  <button onClick={() => setEdit(edit === p.id ? null : p.id)} className="rounded-full px-3 py-1.5 text-xs ring-1 ring-white/20 hover:bg-white/5">Edit</button>
                  {p.id !== "main" && (
                    <button onClick={() => { if (confirmDelete(p.name || "this profile")) lib.removeProfile(p.id); }} className="rounded-full px-3 py-1.5 text-xs text-mist ring-1 ring-white/15 hover:text-white">Delete</button>
                  )}
                </div>
              )}
              {edit === p.id && (
                <ProfileForm
                  profile={{ ...p, name: p.name || fallback }}
                  withKids={p.id !== "main"}
                  onSave={(v) => { lib.updateProfile(p.id, v); setEdit(null); }}
                />
              )}
            </div>
          );
        })}

        {full ? (
          <Link href={signedIn ? "/account" : "/plans"} className="grid place-items-center rounded-3xl border border-dashed border-white/20 p-4 text-center text-sm text-mist hover:text-white">
            <span>
              <span className="mx-auto mb-2 grid h-14 w-14 place-items-center rounded-full ring-1 ring-white/20"><Icon d="M12 5v14M5 12h14" /></span>
              {max === 1 ? "Upgrade to add profiles" : "Upgrade for more profiles"}
              <span className="mt-1 block text-[11px]">Standard 3 · Premium 5</span>
            </span>
          </Link>
        ) : adding ? (
          <div className="glass rounded-3xl p-4">
            <p className="font-display text-lg font-semibold">New profile</p>
            <ProfileForm
              profile={{ name: "" }}
              withKids
              onSave={(v) => { if (v.name) { lib.addProfile(v, max); setAdding(false); } }}
            />
          </div>
        ) : (
          <button onClick={() => setAdding(true)} className="grid place-items-center rounded-3xl border border-dashed border-white/20 p-4 text-sm text-mist hover:text-white">
            <span>
              <span className="mx-auto mb-2 grid h-14 w-14 place-items-center rounded-full ring-1 ring-white/20"><Icon d="M12 5v14M5 12h14" /></span>
              Add profile
              <span className="mt-1 block text-[11px]">{max - profiles.length} left on your plan</span>
            </span>
          </button>
        )}
      </div>
    </div>
  );
}

// A plain confirm is fine here: deleting a profile removes its list and history on this device.
const confirmDelete = (name: string) => window.confirm(`Delete ${name}? Its list, likes and history are removed.`);

function ProfileForm({
  profile, onSave, withKids,
}: { profile: { name: string; photo?: string; kids?: boolean }; onSave: (p: { name: string; photo?: string; kids?: boolean }) => void; withKids?: boolean }) {
  const [name, setName] = useState(profile.name);
  const [photo, setPhoto] = useState(profile.photo);
  const [kids, setKids] = useState(Boolean(profile.kids));
  const onFile = (f?: File) => {
    if (!f) return;
    const img = new Image();
    img.onload = () => {
      // Keep it small: a 160px square, stored in this browser only.
      const c = document.createElement("canvas");
      c.width = c.height = 160;
      const g = c.getContext("2d")!;
      const side = Math.min(img.width, img.height);
      g.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 160, 160);
      setPhoto(c.toDataURL("image/jpeg", 0.85));
      URL.revokeObjectURL(img.src);
    };
    img.src = URL.createObjectURL(f);
  };
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSave(withKids ? { name: name.trim(), photo, kids } : { name: name.trim(), photo }); }} className="mt-4 space-y-2 text-left">
      <label className="block text-xs text-mist">
        Display name
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} className="mt-1 w-full rounded-xl bg-white/10 px-3 py-2 text-sm text-white outline-none focus:ring-1 focus:ring-white/30" />
      </label>
      <label className="block text-xs text-mist">
        Photo
        <input type="file" accept="image/*" onChange={(e) => onFile(e.target.files?.[0])} className="mt-1 block w-full text-xs" />
      </label>
      {withKids && (
        <label className="flex items-center gap-2 text-xs text-mist">
          <input type="checkbox" checked={kids} onChange={(e) => setKids(e.target.checked)} className="accent-[#cdb69e]" />
          Kids profile (Tous publics and -10 only)
        </label>
      )}
      <button className="liquid liquid-press w-full rounded-full py-2 text-sm font-semibold">Save</button>
    </form>
  );
}
