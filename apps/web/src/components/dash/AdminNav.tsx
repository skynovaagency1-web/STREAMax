"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Logo } from "../Logo";

const NAV = [
  { href: "/admin", label: "Overview", icon: "◎" },
  { href: "/admin/creators", label: "All creators", icon: "☰" },
  { href: "/admin/creators?kind=artist", label: "Music artists", icon: "♪" },
  { href: "/admin/creators?kind=filmmaker", label: "Filmmakers", icon: "▶" },
  { href: "/admin/verification", label: "Verification", icon: "✓" },
  { href: "/admin/payouts", label: "Payout calculator", icon: "€" },
  { href: "/admin/moderation", label: "Moderation", icon: "⚑" },
  { href: "/admin/messages", label: "Messages", icon: "✉" },
];

/** Admin side navigation: a glass pill rail on desktop, a scrolling pill row on mobile. */
export function AdminNav() {
  const path = usePathname();
  const kind = useSearchParams().get("kind");
  const active = (href: string) => {
    const [p, q] = href.split("?");
    if (q) return path === p && `?${q}` === `?kind=${kind}`;
    if (p === "/admin") return path === "/admin";
    if (p === "/admin/creators") return path.startsWith(p) && !kind;
    return path.startsWith(p);
  };
  return (
    <aside className="lg:sticky lg:top-4 lg:h-[calc(100dvh-2rem)] lg:w-60 lg:shrink-0">
      <div className="glass flex items-center gap-3 rounded-card p-3 lg:h-full lg:flex-col lg:items-stretch lg:p-4">
        <Link href="/admin" className="shrink-0 px-1 lg:mb-1 lg:px-2" aria-label="Davimaxx admin">
          <Logo product="Admin" />
        </Link>
        <nav className="no-scrollbar flex flex-1 gap-1 overflow-x-auto lg:flex-col lg:overflow-visible">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={`flex items-center gap-2.5 rounded-full px-3.5 py-2 text-sm whitespace-nowrap transition ${
                active(n.href) ? "bg-white/12 text-white ring-1 ring-white/15" : "text-mist hover:bg-white/5 hover:text-white"
              }`}
            >
              <span aria-hidden className="w-4 text-center font-mono text-xs">{n.icon}</span>
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="hidden border-t border-white/10 pt-3 text-xs text-mist lg:block">
          <p className="label">Preview</p>
          <Link href="/music/studio" className="mt-2 block hover:text-white">Artist dashboard ↗</Link>
          <Link href="/studio" className="mt-1 block hover:text-white">Filmmaker dashboard ↗</Link>
          <Link href="/join" className="mt-1 block hover:text-white">Creator sign-up page ↗</Link>
          <Link href="/" className="mt-3 block hover:text-white">← Back to Davimaxx</Link>
        </div>
      </div>
    </aside>
  );
}
