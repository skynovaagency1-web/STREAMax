import Link from "next/link";
import type { Metadata } from "next";
import { CREATOR_SHARE } from "@davimax/core";
import { COUNTRIES } from "@davimax/core/countries";
import { InfoHero } from "@/components/info/Hero";
import { pickLang, tr } from "@/lib/lang";

export const metadata: Metadata = {
  title: "For creators",
  description: "Artists and filmmakers from any country: publish on Davimaxx Music and Davimaxx TV, keep 70%, get paid monthly in your currency.",
};

export default async function CreatorsPage({ searchParams }: { searchParams: Promise<{ lang?: string }> }) {
  const lang = pickLang((await searchParams).lang);
  const t = (en: string, fr: string) => tr(lang, en, fr);
  const q = lang === "fr" ? "?lang=fr" : "";
  const amp = lang === "fr" ? "&lang=fr" : "";
  const share = Math.round(CREATOR_SHARE * 100);
  const name = (c: (typeof COUNTRIES)[number]) => (lang === "fr" ? c.nameFr : c.name);
  const stripe = COUNTRIES.filter((c) => c.route === "stripe").map(name);
  const manual = COUNTRIES.filter((c) => c.route === "manual").map(name);

  const why = [
    [`${share}%`, t("of what your work earns is yours: subscriptions, ads, rentals, sales and tips.", "de ce que vos œuvres rapportent vous revient : abonnements, pub, locations, ventes et pourboires.")],
    [t("Monthly", "Chaque mois"), t("payouts in your own currency, with a clear statement of every euro.", "des versements dans votre devise, avec un relevé clair de chaque euro.")],
    [t("Your rights", "Vos droits"), t("stay yours. Non-exclusive licence: publish elsewhere too, remove any time.", "restent les vôtres. Licence non exclusive : publiez ailleurs, retirez quand vous voulez.")],
    [t("Worldwide", "Monde entier"), t("from Paris to Lagos, Dakar, Kinshasa, Nairobi, London or Montréal.", "de Paris à Lagos, Dakar, Kinshasa, Nairobi, Londres ou Montréal.")],
  ];
  const steps = [
    [t("Apply", "Postulez"), t("Tell us who you are and share links to your work. 5 minutes.", "Présentez-vous et partagez des liens vers votre travail. 5 minutes.")],
    [t("Get verified", "Faites-vous vérifier"), t("Send your ID, proof you own your work and your tax and bank details.", "Envoyez votre pièce d'identité, la preuve de vos droits, vos informations fiscales et bancaires.")],
    [t("Publish", "Publiez"), t("Upload tracks, films or series. We check each one before it goes live.", "Mettez en ligne titres, films ou séries. Chacun est vérifié avant publication.")],
    [t("Get paid", "Soyez payé"), t("Follow plays, views and earnings in your dashboard. Paid every month.", "Suivez écoutes, vues et revenus dans votre tableau de bord. Payé chaque mois.")],
  ];
  const docs = [
    [t("Identity", "Identité"), [
      t("Passport, ID card or residence permit", "Passeport, carte d'identité ou titre de séjour"),
      t("Under 18: a parent or guardian signs too", "Moins de 18 ans : un parent ou tuteur signe aussi"),
      t("Documents not in French or English: a sworn translation", "Documents ni en français ni en anglais : une traduction assermentée"),
    ]],
    [t("Your rights", "Vos droits"), [
      t("Music: you own the masters and songs; former label release letter; sample clearances; split sheets", "Musique : vous détenez les masters et les chansons ; lettre de libération d'un ancien label ; autorisations de samples ; répartition des droits"),
      t("Film: producer agreement, actor releases, music licences, letter from any former distributor", "Film : contrat de production, autorisations des acteurs, licences musicales, lettre de tout ancien distributeur"),
    ]],
    [t("Tax", "Fiscalité"), [
      t("Your local tax number (numéro fiscal, TIN, NIF, KRA PIN, NINEA…)", "Votre numéro fiscal local (numéro fiscal, TIN, NIF, KRA PIN, NINEA…)"),
      t("Outside France: a certificate of tax residence (French form 5000) so the tax treaty applies", "Hors de France : une attestation de résidence fiscale (formulaire 5000) pour appliquer la convention fiscale"),
      t("Company: registration (Kbis, CAC, RCCM…) and VAT number", "Société : immatriculation (Kbis, CAC, RCCM…) et numéro de TVA"),
    ]],
    [t("Getting paid", "Être payé"), [
      t("A bank account in your name or your company's (IBAN, or SWIFT/BIC + account number)", "Un compte bancaire à votre nom ou celui de votre société (IBAN, ou SWIFT/BIC + numéro de compte)"),
      t("A bank letter or recent statement showing the account holder", "Un RIB, une lettre de la banque ou un relevé récent montrant le titulaire"),
    ]],
  ] as const;

  return (
    <div className="space-y-8">
      <InfoHero
        label={t("For artists and filmmakers", "Pour les artistes et cinéastes")}
        title={t("Your music and films, seen and heard around the world", "Votre musique et vos films, vus et entendus dans le monde entier")}
        intro={t(`Publish on Davimaxx Music and Davimaxx TV, wherever you live. You keep ${share}%.`, `Publiez sur Davimaxx Music et Davimaxx TV, où que vous viviez. Vous gardez ${share} %.`)}
      >
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href={`/join?kind=artist${amp}`} className="btn brand-gradient rounded-full px-5 py-2.5 text-sm font-semibold text-on-accent">{t("Join as an artist", "Rejoindre comme artiste")}</Link>
          <Link href={`/join?kind=filmmaker${amp}`} className="btn brand-gradient rounded-full px-5 py-2.5 text-sm font-semibold text-on-accent">{t("Join as a filmmaker", "Rejoindre comme cinéaste")}</Link>
        </div>
      </InfoHero>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {why.map(([big, text]) => (
          <div key={big} className="glass rounded-card p-5">
            <p className="font-display text-3xl font-semibold text-brand">{big}</p>
            <p className="mt-1 text-sm text-mist">{text}</p>
          </div>
        ))}
      </div>

      <section className="glass rounded-card p-6 sm:p-8">
        <h2 className="font-display text-3xl font-semibold">{t("How it works", "Comment ça marche")}</h2>
        <ol className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map(([title, text], i) => (
            <li key={title}>
              <p className="font-mono text-xs text-amber">0{i + 1}</p>
              <p className="mt-1 font-semibold">{title}</p>
              <p className="mt-1 text-sm text-mist">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="documents" className="scroll-mt-6">
        <h2 className="font-display text-3xl font-semibold">{t("Documents we'll ask for", "Les documents demandés")}</h2>
        <p className="mt-1 text-sm text-mist">{t("You send them after applying, through a secure link. They are only used to verify you and pay you.", "Vous les envoyez après votre candidature, via un lien sécurisé. Ils servent uniquement à vous vérifier et vous payer.")}</p>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {docs.map(([title, items]) => (
            <div key={title} className="glass rounded-card p-6">
              <h3 className="font-display text-xl font-semibold">{title}</h3>
              <ul className="mt-2 space-y-1.5 text-sm text-mist">{items.map((d) => <li key={d} className="flex gap-2"><span aria-hidden className="text-amber">·</span>{d}</li>)}</ul>
            </div>
          ))}
        </div>
      </section>

      <section className="glass rounded-card p-6 sm:p-8">
        <h2 className="font-display text-3xl font-semibold">{t("Getting paid, country by country", "Être payé, pays par pays")}</h2>
        <div className="mt-5 grid gap-6 md:grid-cols-2">
          <div>
            <p className="font-semibold">{t("Paid directly by Stripe, in your currency", "Payé directement par Stripe, dans votre devise")}</p>
            <p className="mt-2 text-sm text-mist">{stripe.join(", ")}{t(", and the rest of the EU.", ", et le reste de l'UE.")}</p>
          </div>
          <div>
            <p className="font-semibold">{t("Paid by international bank transfer", "Payé par virement international")}</p>
            <p className="mt-2 text-sm text-mist">{manual.join(", ")}{t(", and any other country.", ", et tout autre pays.")}</p>
          </div>
        </div>
        <p className="mt-5 text-xs text-mist">{t("Under 20 € in a month rolls over to the next month. Taxes depend on where you live: we send you a yearly statement for your tax return.", "Moins de 20 € sur un mois est reporté au mois suivant. Les impôts dépendent de votre pays : nous vous envoyons un relevé annuel pour votre déclaration.")}</p>
      </section>

      <section className="glass flex flex-wrap items-center justify-between gap-4 rounded-card p-6 sm:p-8">
        <div>
          <h2 className="font-display text-2xl font-semibold">{t("Questions before you apply?", "Des questions avant de postuler ?")}</h2>
          <p className="text-sm text-mist">{t("Read the FAQ or write to us. We answer in English and French.", "Lisez la FAQ ou écrivez-nous. Nous répondons en français et en anglais.")}</p>
        </div>
        <div className="flex gap-3">
          <Link href={`/faq${q}`} className="rounded-full border border-white/20 px-5 py-2.5 text-sm hover:bg-white/5">FAQ</Link>
          <Link href={`/contact?topic=creator${amp}`} className="rounded-full border border-white/20 px-5 py-2.5 text-sm hover:bg-white/5">Contact</Link>
        </div>
      </section>
    </div>
  );
}
