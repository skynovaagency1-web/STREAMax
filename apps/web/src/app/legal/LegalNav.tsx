import Link from "next/link";

export const LEGAL_LINKS = [
  ["/legal/mentions-legales", "Mentions légales"],
  ["/legal/terms", "Conditions d'utilisation"],
  ["/legal/privacy", "Confidentialité"],
  ["/legal/cookies", "Cookies"],
  ["/legal/takedown", "Signaler un contenu"],
] as const;

export function LegalNav() {
  return (
    <nav aria-label="Pages légales" className="glass h-max rounded-card p-2 text-sm md:sticky md:top-6">
      {LEGAL_LINKS.map(([href, label]) => (
        <Link key={href} href={href} className="block rounded-xl px-3 py-2 text-mist hover:bg-white/10 hover:text-white">
          {label}
        </Link>
      ))}
    </nav>
  );
}
