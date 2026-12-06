import Link from "next/link";
import { CookieSettingsButton } from "./CookieBanner";

/** Legal links shown in both product footers. */
export function LegalLinks() {
  const a = "hover:text-white";
  return (
    <nav aria-label="Legal" lang="fr" className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-xs text-mist">
      <Link href="/about?lang=fr" className={a}>À propos</Link>
      <Link href="/contact?lang=fr" className={a}>Contact</Link>
      <Link href="/faq?lang=fr" className={a}>FAQ</Link>
      <Link href="/creators?lang=fr" className={a}>Devenir créateur</Link>
      <Link href="/legal/mentions-legales" className={a}>Mentions légales</Link>
      <Link href="/legal/terms" className={a}>CGU / CGV</Link>
      <Link href="/legal/privacy" className={a}>Confidentialité</Link>
      <Link href="/legal/cookies" className={a}>Cookies</Link>
      <Link href="/legal/takedown" className={a}>Signaler un contenu</Link>
      <Link href="/account/parental" className={a}>Contrôle parental</Link>
      <CookieSettingsButton className={a} />
    </nav>
  );
}
