"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

const LINKS: [string, string, string][] = [
  ["/about", "About us", "À propos"],
  ["/creators", "For creators", "Créateurs"],
  ["/faq", "FAQ", "FAQ"],
  ["/contact", "Contact", "Contact"],
];

/** Pill nav for the public info pages, keeping the chosen language, plus an EN / FR switch. */
export function InfoNav() {
  const path = usePathname();
  const fr = useSearchParams().get("lang") === "fr";
  const q = fr ? "?lang=fr" : "";
  return (
    <div className="flex flex-1 flex-wrap items-center justify-end gap-1">
      <nav aria-label={fr ? "Informations" : "Information"} className="no-scrollbar flex gap-1 overflow-x-auto">
        {LINKS.map(([href, en, frLabel]) => (
          <Link key={href} href={href + q}
            className={`rounded-full px-3.5 py-1.5 text-sm whitespace-nowrap transition ${path === href || (href === "/creators" && path === "/join") ? "bg-white/12 text-white ring-1 ring-white/15" : "text-mist hover:text-white"}`}>
            {fr ? frLabel : en}
          </Link>
        ))}
      </nav>
      <div className="ml-2 flex rounded-full bg-white/5 p-0.5 text-xs" role="group" aria-label="Language / Langue">
        <Link href={path} aria-current={!fr} className={`rounded-full px-2.5 py-1 ${!fr ? "bg-white/12 text-white" : "text-mist hover:text-white"}`}>EN</Link>
        <Link href={`${path}?lang=fr`} aria-current={fr} className={`rounded-full px-2.5 py-1 ${fr ? "bg-white/12 text-white" : "text-mist hover:text-white"}`}>FR</Link>
      </div>
    </div>
  );
}
