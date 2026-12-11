import Link from "next/link";
import type { Metadata } from "next";
import { CONTACT_TOPICS } from "@davimax/core/apply";
import { InfoHero } from "@/components/info/Hero";
import { COMPANY } from "@/lib/company";
import { pickLang, tr } from "@/lib/lang";

export const metadata: Metadata = { title: "Contact", description: "Contact the Davimaxx team: help, creators, rights, press and partnerships." };

const input = "mt-1 w-full rounded-2xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm placeholder:text-mist/60 focus:border-white/40 focus:outline-none";

export default async function ContactPage({ searchParams }: { searchParams: Promise<{ lang?: string; sent?: string; error?: string; topic?: string }> }) {
  const sp = await searchParams;
  const lang = pickLang(sp.lang);
  const t = (en: string, fr: string) => tr(lang, en, fr);
  const q = lang === "fr" ? "?lang=fr" : "";
  const errors = new Set((sp.error ?? "").split(",").filter(Boolean));

  const TOPIC: Record<(typeof CONTACT_TOPICS)[number], string> = {
    viewer: t("Help with my account or a subscription", "Aide sur mon compte ou un abonnement"),
    creator: t("I'm an artist or filmmaker", "Je suis artiste ou cinéaste"),
    rights: t("Copyright or a content problem", "Droits d'auteur ou contenu problématique"),
    press: t("Press", "Presse"),
    partners: t("Partnerships and advertising", "Partenariats et publicité"),
    other: t("Something else", "Autre chose"),
  };
  const direct = [
    [t("General", "Général"), COMPANY.email],
    [t("Privacy and personal data", "Vie privée et données personnelles"), COMPANY.privacyEmail],
    [t("Legal and copyright", "Juridique et droits d'auteur"), COMPANY.legalEmail],
  ];

  return (
    <div className="space-y-8">
      <InfoHero
        label="Contact"
        title={t("Talk to the Davimaxx team", "Parlez à l'équipe Davimaxx")}
        intro={t("We answer in English or French, usually within 2 working days.", "Nous répondons en français ou en anglais, en général sous 2 jours ouvrés.")}
      />

      <div className="grid items-start gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section className="glass rounded-card p-6 sm:p-8">
          {sp.sent ? (
            <div role="status">
              <h2 className="font-display text-3xl font-semibold">{t("Message sent. Thank you!", "Message envoyé. Merci !")}</h2>
              <p className="mt-2 text-mist">
                {sp.sent === "demo"
                  ? t("Demo mode: the site isn't connected to its database yet, so this message wasn't saved. Please email us instead.", "Mode démo : le site n'est pas encore relié à sa base de données, ce message n'a donc pas été enregistré. Écrivez-nous plutôt par e-mail.")
                  : t("We'll reply to your email address soon.", "Nous vous répondrons bientôt par e-mail.")}
              </p>
              <Link href={`/contact${q}`} className="mt-5 inline-block text-sm text-mist hover:text-white">{t("Send another message →", "Envoyer un autre message →")}</Link>
            </div>
          ) : (
            <form action="/api/contact" method="post" className="space-y-4">
              <input type="hidden" name="lang" value={lang} />
              <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
              {(errors.has("save") || errors.has("form")) && <p className="rounded-2xl border border-[#c98b7a]/40 bg-[#c98b7a]/10 px-4 py-3 text-sm">{t("Something went wrong. Please try again or email us.", "Une erreur est survenue. Réessayez ou écrivez-nous.")}</p>}
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm">{t("Your name", "Votre nom")}
                  <input name="name" required maxLength={120} className={input} aria-invalid={errors.has("name")} />
                </label>
                <label className="block text-sm">{t("Email", "E-mail")}
                  <input name="email" type="email" required className={input} aria-invalid={errors.has("email")} />
                  {errors.has("email") && <span className="mt-1 block text-xs text-[#e8b9ab]">{t("Check your email address.", "Vérifiez votre adresse e-mail.")}</span>}
                </label>
              </div>
              <label className="block text-sm">{t("What is it about?", "C'est à quel sujet ?")}
                <select name="topic" defaultValue={sp.topic && sp.topic in TOPIC ? sp.topic : "viewer"} className={`${input} bg-[#1b1512]`}>
                  {CONTACT_TOPICS.map((k) => <option key={k} value={k}>{TOPIC[k]}</option>)}
                </select>
              </label>
              <label className="block text-sm">{t("Message", "Message")}
                <textarea name="message" required minLength={10} maxLength={5000} rows={6} className={input} aria-invalid={errors.has("message")} />
                {errors.has("message") && <span className="mt-1 block text-xs text-[#e8b9ab]">{t("Write a little more (at least 10 characters).", "Écrivez un peu plus (10 caractères minimum).")}</span>}
              </label>
              <p className="text-xs text-mist">
                {t("We only use your details to answer you. ", "Vos informations servent uniquement à vous répondre. ")}
                <Link href="/legal/privacy" className="underline decoration-white/30 underline-offset-4 hover:text-white">{t("Privacy policy", "Politique de confidentialité")}</Link>
              </p>
              <button className="btn brand-gradient rounded-full px-6 py-2.5 text-sm font-semibold text-on-accent">{t("Send message", "Envoyer")}</button>
            </form>
          )}
        </section>

        <div className="space-y-6">
          <section className="glass rounded-card p-6">
            <h2 className="font-display text-xl font-semibold">{t("Email us directly", "Écrivez-nous directement")}</h2>
            <ul className="mt-3 space-y-3 text-sm">
              {direct.map(([label, email]) => (
                <li key={email}>
                  <p className="text-mist">{label}</p>
                  <a href={`mailto:${email}`} className="underline decoration-white/30 underline-offset-4 hover:decoration-white">{email}</a>
                </li>
              ))}
            </ul>
          </section>
          <section className="glass rounded-card p-6 text-sm">
            <h2 className="font-display text-xl font-semibold">{t("Quick answers", "Réponses rapides")}</h2>
            <ul className="mt-3 space-y-2 text-mist">
              <li><Link href={`/faq${q}`} className="hover:text-white">{t("Questions about plans, ads and accounts →", "Questions sur les offres, la pub et les comptes →")}</Link></li>
              <li><Link href={`/creators${q}`} className="hover:text-white">{t("How to publish and get paid →", "Publier et être payé →")}</Link></li>
              <li><Link href="/legal/takedown" className="hover:text-white">{t("Report content that breaks the rules →", "Signaler un contenu illicite →")}</Link></li>
            </ul>
          </section>
          <section className="glass rounded-card p-6 text-sm text-mist">
            <p className="text-white">{COMPANY.name}</p>
            <p>{COMPANY.address.startsWith("[") ? t("France", "France") : COMPANY.address}</p>
          </section>
        </div>
      </div>
    </div>
  );
}
