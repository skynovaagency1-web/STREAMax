"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "../Logo";
import { usePlan } from "../PlanProvider";
import { LensNav } from "../LensNav";

type NavItem = { href: string; label: string; icon: string; top?: boolean; mobile?: boolean };

/** Top pill: Home | Albums | Playlists | Film Scores | My Music (Creator Studio sits on the right). */
const NAV: NavItem[] = [
  { href: "/music", label: "Home", top: true, mobile: true, icon: "M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1Z" },
  { href: "/music/albums", label: "Albums", top: true, icon: "M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18Zm0 6.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5Z" },
  { href: "/music/playlists", label: "Playlists", top: true, icon: "M4 6h12M4 11h12M4 16h7m6-2v6m-3-3h6" },
  { href: "/music/soundtracks", label: "Film Scores", top: true, mobile: true, icon: "M4 5h16v14H4zM4 9h16M8 5v4m4-4v4m4-4v4" },
  { href: "/music/me", label: "My Music", top: true, mobile: true, icon: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8a7 7 0 0 1 14 0" },
  { href: "/music/search", label: "Search", mobile: true, icon: "M11 4a7 7 0 1 1 0 14 7 7 0 0 1 0-14Zm9 16-4-4" },
  { href: "/music/library", label: "Library", icon: "M5 4v16M9 4v16M13 5l5 15" },
  { href: "/music/karaoke", label: "Karaoke", mobile: true, icon: "M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3Zm-6 8a6 6 0 0 0 12 0M12 17v4" },
  { href: "/music/premium", label: "Premium", icon: "M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7Z" },
];

function useHere() {
  const path = usePathname();
  // On music.davimaxx.com the browser shows "/x" for "/music/x".
  return path.startsWith("/music") ? path : `/music${path === "/" ? "" : path}`;
}

const isActive = (here: string, href: string) => (href === "/music" ? here === "/music" : here.startsWith(href));

/**
 * Davimaxx Music header, after the reference photo: the wordmark sits on the sand,
 * a frosted pill holds the main tabs, and a slim vertical pill toolbar floats on the left.
 */
export function MusicHeader({ switcher }: { switcher?: React.ReactNode }) {
  const here = useHere();
  const { musicPremium, mode, signedIn } = usePlan();
  return (
    <>
      <header className="sticky top-0 z-40 px-4 pt-4 sm:px-8">
        <div className="mx-auto flex max-w-[1400px] items-center gap-4">
          <Link href="/music" aria-label="Davimaxx Music home" className="glass shrink-0 rounded-full py-1.5 pr-4 pl-1.5">
            <Logo product="Music" />
          </Link>
          {switcher && <div className="hidden sm:block">{switcher}</div>}
          <LensNav label="Music" activeKey={here} className="glass no-scrollbar mx-auto hidden items-center gap-1 rounded-full p-1.5 md:flex">
            {NAV.filter((n) => n.top).map((n) => {
              const active = isActive(here, n.href);
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  aria-current={active ? "page" : undefined}
                  data-active={active ? "" : undefined}
                  className={`relative z-[1] flex items-center gap-2 rounded-full px-4 py-2 text-sm whitespace-nowrap transition-colors ${active ? "text-white" : "text-mist hover:text-white"}`}
                >
                  <Icon d={n.icon} />
                  {n.label}
                </Link>
              );
            })}
          </LensNav>
          <div className="ml-auto flex items-center gap-2">
            <Link href="/music/studio" className="shine-link on-light hidden rounded-full px-4 py-2 text-sm whitespace-nowrap sm:inline-flex">
              <span>Creator Studio</span>
            </Link>
            {switcher && <div className="sm:hidden">{switcher}</div>}
            {mode === "live" && !signedIn ? (
              <Link href="/login" className="glass liquid-press rounded-full px-4 py-2 text-sm">Sign in</Link>
            ) : (
              <Link href="/music/search" aria-label="Search" className="glass liquid-press hidden h-10 w-10 place-items-center rounded-full sm:grid">
                <Icon d="M11 4a7 7 0 1 1 0 14 7 7 0 0 1 0-14Zm9 16-4-4" />
              </Link>
            )}
            <Link href="/music/premium" className={`liquid-press hidden rounded-full px-4 py-2 text-sm font-medium sm:inline-flex ${musicPremium ? "glass" : "liquid text-white"}`}>
              {musicPremium ? "Premium" : "Go Premium"}
            </Link>
          </div>
        </div>
      </header>

      {/* Mobile: bottom tab bar with a curved top edge (after the user's stacked-cards reference). */}
      <LensNav
        label="Music"
        activeKey={here}
        className="glass fixed! inset-x-3 bottom-3 z-50 grid grid-cols-5 rounded-t-[40px] rounded-b-[24px] px-2 pt-3 pb-2 md:hidden"
      >
        {NAV.filter((n) => n.mobile).map((n) => {
          const active = isActive(here, n.href);
          return (
            <Link
              key={n.href}
              href={n.href}
              aria-current={active ? "page" : undefined}
              data-active={active ? "" : undefined}
              className={`relative z-[1] flex flex-col items-center gap-1 rounded-full py-2 font-mono text-[9px] tracking-[0.12em] uppercase transition-colors ${active ? "text-white" : "text-mist"}`}
            >
              <Icon d={n.icon} />
              {n.label}
            </Link>
          );
        })}
      </LensNav>

      {/* Vertical pill toolbar (desktop). */}
      <LensNav label="Shortcuts" activeKey={here} className="glass fixed! top-1/2 left-5 z-40 hidden -translate-y-1/2 flex-col gap-2 rounded-full p-2 lg:flex">
        {NAV.map((n) => {
          const active = isActive(here, n.href);
          return (
            <Link
              key={n.href}
              href={n.href}
              aria-label={n.label}
              title={n.label}
              aria-current={active ? "page" : undefined}
              data-active={active ? "" : undefined}
              className={`relative z-[1] grid h-11 w-11 place-items-center rounded-full transition-colors ${active ? "text-white" : "text-mist hover:text-white"}`}
            >
              <Icon d={n.icon} />
            </Link>
          );
        })}
        <Link href="/music/studio" aria-label="Upload your music" title="Upload your music" className="relative z-[1] grid h-11 w-11 place-items-center rounded-full text-mist hover:text-white">
          <Icon d="M12 16V4m0 0L7 9m5-5 5 5M5 20h14" />
        </Link>
      </LensNav>
    </>
  );
}

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}
