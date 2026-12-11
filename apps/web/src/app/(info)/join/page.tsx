import Link from "next/link";
import type { Metadata } from "next";
import { countryInfo } from "@davimax/core/countries";
import { InfoHero } from "@/components/info/Hero";
import { JoinForm } from "@/components/info/JoinForm";
import { pickLang, tr } from "@/lib/lang";

export const metadata: Metadata = { title: "Join Davimaxx", description: "Apply to publish your music or films on Davimaxx, from any country. Keep 70% of what your work earns." };

export default async function JoinPage({ searchParams }: { searchParams: Promise<{ lang?: string; kind?: string; sent?: string; error?: string; country?: string }> }) {
  const sp = await searchParams;
  const lang = pickLang(sp.lang);
  const t = (en: string, fr: string) => tr(lang, en, fr);
  const q = lang === "fr" ? "?lang=fr" : "";
  const kind = sp.kind === "artist" ? "artist" : "filmmaker";

  if (sp.sent) {
    const c = countryInfo(sp.country);
    return (
      <div className="space-y-6">
        <InfoHero
          label={t("Application sent", "Candidature envoyée")}
          title={t("Thank you! We'll be in touch.", "Merci ! Nous revenons vers vous.")}
          intro={sp.sent === "demo"
            ? t("Demo mode: the site isn't connected to its database yet, so this application wasn't saved.", "Mode démo : le site n'est pas encore relié à sa base de données, cette candidature n'a donc pas été enregistrée.")
            : t("We read every application, usually within 2 working days. Watch your inbox (and spam folder).", "Nous lisons chaque candidature, en général sous 2 jours ouvrés. Surveillez votre boîte mail (et les spams).")}
        />
        <section className="glass rounded-card p-6 sm:p-8">
          <h2 className="font-display text-2xl font-semibold">{t("What happens next", "La suite")}</h2>
          <ol className="mt-4 space-y-3 text-sm">
            {[
              t("We send you a secure link to upload your ID and proof that you own your work.", "Nous vous envoyons un lien sécurisé pour déposer votre pièce d'identité et la preuve que l'œuvre est à vous."),
              t(`You add your tax number${c.code !== "XX" ? ` (${c.taxId})` : ""} and bank details.`, `Vous ajoutez votre numéro fiscal${c.code !== "XX" ? ` (${c.taxId})` : ""} et vos coordonnées bancaires.`),
              t("We check everything and verify your account.", "Nous vérifions tout et validons votre compte."),
              t(`You publish, and get paid every month${c.code !== "XX" ? ` in ${c.currency}` : ""}.`, `Vous publiez, et êtes payé chaque mois${c.code !== "XX" ? ` en ${c.currency}` : ""}.`),
            ].map((s, i) => (
              <li key={s} className="flex gap-3"><span className="font-mono text-amber">0{i + 1}</span><span>{s}</span></li>
            ))}
          </ol>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href={kind === "artist" ? "/music/studio" : "/studio"} className="btn brand-gradient rounded-full px-5 py-2.5 text-sm font-semibold text-on-accent">{t("Preview your dashboard", "Voir votre tableau de bord")}</Link>
            <Link href={`/faq${q}`} className="rounded-full border border-white/20 px-5 py-2.5 text-sm hover:bg-white/5">FAQ</Link>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <InfoHero
        label={t("Join Davimaxx", "Rejoindre Davimaxx")}
        title={t("Publish your work. Keep 70%.", "Publiez vos œuvres. Gardez 70 %.")}
        intro={t("Artists and filmmakers from every country are welcome. Takes about 5 minutes.", "Artistes et cinéastes de tous les pays sont les bienvenus. Environ 5 minutes.")}
      />
      <JoinForm lang={lang} kind={kind} errors={(sp.error ?? "").split(",").filter(Boolean)} />
    </div>
  );
}
