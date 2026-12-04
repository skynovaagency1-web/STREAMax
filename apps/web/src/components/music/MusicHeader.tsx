"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "../Logo";
import { usePlan } from "../PlanProvider";

const NAV = [
  { href: "/music", label: "Home" },
  { href: "/music/search", label: "Search" },
  { href: "/music/library", label: "Library" },
  { href: "/studio", label: "For artists" },
];

/** Davimax Music header: floating pill navigation. */
export function MusicHeader({ switcher }: { switcher?: React.ReactNode }) {
  const path = usePathname();
  const { musicPremium, mode, signedIn } = usePlan();
  // On music.davimax.com the browser shows "/x" for "/music/x".
  const here = path.startsWith("/music") ? path : `/music${path === "/" ? "" : path}`;
  return (
    <header className="sticky top-0 z-40 px-4 pt-4 sm:px-8">
      <div className="mx-auto flex max-w-[1400px] items-center gap-4">
        <Link href="/music" aria-label="Davimax Music home" className="glass rounded-full px-4 py-2">
          <Logo product="Music" />
        </Link>
        <nav className="glass no-scrollbar mx-auto hidden items-center gap-1 overflow-x-auto rounded-full p-1 md:flex">
          {NAV.map((n) => {
            const active = n.href === "/music" ? here === "/music" : here.startsWith(n.href);
            return (
              <Link
                key={n.href}
                href={n.href}
                className={`rounded-full px-4 py-2 text-sm whitespace-nowrap transition ${active ? "bg-white/15 text-white" : "text-mist hover:text-white"}`}
              >
                {n.label}
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          {switcher}
          {mode === "live" && (
            <Link href={signedIn ? "/account" : "/login"} className="glass rounded-full px-4 py-2 text-sm text-mist hover:text-white">
              {signedIn ? "Account" : "Sign in"}
            </Link>
          )}
          <Link
            href="/music/premium"
            className={musicPremium ? "glass rounded-full px-4 py-2 text-sm text-mist" : "brand-gradient rounded-full px-4 py-2 text-sm font-semibold text-ink-950"}
          >
            {musicPremium ? "Premium" : "Go Premium"}
          </Link>
        </div>
      </div>
      <nav className="no-scrollbar mx-auto mt-2 flex max-w-[1400px] gap-1 overflow-x-auto md:hidden">
        {NAV.map((n) => (
          <Link key={n.href} href={n.href} className="glass rounded-full px-3 py-1.5 text-xs whitespace-nowrap">
            {n.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
