import Link from "next/link";
import type { Metadata } from "next";
import { CREATOR_SHARE, PLANS, RENTAL_HOURS } from "@davimax/core";
import { InfoHero } from "@/components/info/Hero";
import { pickLang, tr } from "@/lib/lang";

export const metadata: Metadata = { title: "FAQ", description: "Answers about Davimaxx plans, ads, accounts, rentals, and publishing as an artist or filmmaker." };

const eur = (c: number) => (c / 100).toLocaleString("fr-FR", { style: "currency", currency: "EUR" });

export default async function FaqPage({ searchParams }: { searchParams: Promise<{ lang?: string }> }) {
  const lang = pickLang((await searchParams).lang);
  const t = (en: string, fr: string) => tr(lang, en, fr);
  const q = lang === "fr" ? "?lang=fr" : "";
  const share = Math.round(CREATOR_SHARE * 100);
  const paid = PLANS.filter((p) => p.priceMonthlyCents > 0).map((p) => `${p.name} ${eur(p.priceMonthlyCents)}`).join(t(" or ", " ou "));

  const sections: { title: string; items: [string, React.ReactNode][] }[] = [
    {
      title: t("Watching and listening", "Regarder et écouter"),
      items: [
        [t("Is Davimaxx free?", "Davimaxx est-il gratuit ?"), t(`Yes. The free plan has ads. To remove them, choose ${paid} per month. You can cancel any time.`, `Oui. L'offre gratuite contient de la publicité. Pour la supprimer, choisissez ${paid} par mois. Résiliable à tout moment.`)],
        [t("What's the difference between Music and TV?", "Quelle différence entre Music et TV ?"), t("Davimaxx Music (music.davimaxx.com) is for songs and albums. Davimaxx TV (tv.davimaxx.com) is for films and series. One account works on both.", "Davimaxx Music (music.davimaxx.com) pour les titres et albums, Davimaxx TV (tv.davimaxx.com) pour les films et séries. Un seul compte pour les deux.")],
        [t("How do rentals work?", "Comment fonctionne la location ?"), t(`Some new films can be rented. Once you press play you have ${RENTAL_HOURS} hours to finish watching. Bought titles stay in your account.`, `Certains films récents se louent. Vous avez ${RENTAL_HOURS} heures pour les regarder. Les titres achetés restent dans votre compte.`)],
        [t("Can I control what my children watch?", "Puis-je contrôler ce que regardent mes enfants ?"), <>{t("Yes. Parental controls hide titles above an age rating and are locked with a PIN. ", "Oui. Le contrôle parental masque les titres au-dessus d'un âge et se verrouille par un code. ")}<Link className="underline decoration-white/30 underline-offset-4 hover:text-white" href="/account/parental">{t("Set it up", "Le configurer")}</Link></>],
        [t("Which countries can watch?", "Dans quels pays peut-on regarder ?"), t("Davimaxx works in any web browser. A few titles may be limited to some countries because of their rights.", "Davimaxx fonctionne dans tout navigateur web. Quelques titres peuvent être limités à certains pays selon leurs droits.")],
        [t("How do I cancel?", "Comment résilier ?"), t("Go to Account, then Manage billing. You keep your plan until the end of the period you paid for.", "Allez dans Compte, puis Gérer la facturation. Vous gardez votre offre jusqu'à la fin de la période payée.")],
      ],
    },
    {
      title: t("Artists and filmmakers", "Artistes et cinéastes"),
      items: [
        [t("Can I join from outside France?", "Puis-je rejoindre Davimaxx hors de France ?"), t("Yes. We welcome creators from every country. You apply online, we verify your account, then you publish.", "Oui. Nous accueillons les créateurs de tous les pays. Vous postulez en ligne, nous vérifions votre compte, puis vous publiez.")],
        [t("How much do I earn?", "Combien vais-je gagner ?"), t(`You keep ${share}% of what your work earns: your share of subscriptions and ads (by plays or minutes watched), plus rentals, purchases and tips. VAT and card fees are taken off first.`, `Vous gardez ${share} % de ce que vos œuvres rapportent : votre part des abonnements et de la pub (selon les écoutes ou minutes vues), plus locations, achats et pourboires. TVA et frais de carte sont déduits avant.`)],
        [t("When and how am I paid?", "Quand et comment suis-je payé ?"), t("Every month, in your own currency. In the EU, UK, US, Canada, Switzerland and Norway, Stripe pays you directly. Elsewhere (for example Nigeria, Côte d'Ivoire or Kenya) we pay by international bank transfer. Under 20 € rolls over to the next month.", "Chaque mois, dans votre devise. Dans l'UE, au Royaume-Uni, aux États-Unis, au Canada, en Suisse et en Norvège, Stripe vous paie directement. Ailleurs (par exemple Nigeria, Côte d'Ivoire ou Kenya), nous payons par virement international. Moins de 20 € est reporté au mois suivant.")],
        [t("Do I keep my rights?", "Est-ce que je garde mes droits ?"), t("Yes. You give Davimaxx a non-exclusive licence to stream and sell your work. You can publish it elsewhere too and remove it when you want.", "Oui. Vous donnez à Davimaxx une licence non exclusive pour diffuser et vendre vos œuvres. Vous pouvez les publier ailleurs et les retirer quand vous voulez.")],
        [t("What documents will you ask for?", "Quels documents demandez-vous ?"), <>{t("An ID, proof you own your work, your tax number and bank details. The exact list depends on your country. ", "Une pièce d'identité, la preuve que l'œuvre vous appartient, votre numéro fiscal et vos coordonnées bancaires. La liste dépend de votre pays. ")}<Link className="underline decoration-white/30 underline-offset-4 hover:text-white" href={`/creators${q}#documents`}>{t("See the list", "Voir la liste")}</Link></>],
        [t("I'm under 18. Can I join?", "J'ai moins de 18 ans. Puis-je m'inscrire ?"), t("Yes, if a parent or legal guardian signs the agreement with you and sends their ID too.", "Oui, si un parent ou tuteur légal signe le contrat avec vous et envoie aussi sa pièce d'identité.")],
      ],
    },
  ];

  return (
    <div className="space-y-8">
      <InfoHero label="FAQ" title={t("Questions and answers", "Questions fréquentes")} intro={t("Can't find your answer? Write to us.", "Vous ne trouvez pas la réponse ? Écrivez-nous.")}>
        <Link href={`/contact${q}`} className="mt-5 inline-block rounded-full border border-white/20 px-5 py-2 text-sm hover:bg-white/5">{t("Contact us", "Nous contacter")}</Link>
      </InfoHero>
      {sections.map((s) => (
        <section key={s.title} className="glass rounded-card p-6 sm:p-8">
          <h2 className="font-display text-2xl font-semibold">{s.title}</h2>
          <div className="mt-4 divide-y divide-white/10">
            {s.items.map(([question, answer]) => (
              <details key={question} className="group py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
                  {question}
                  <span aria-hidden className="text-mist transition group-open:rotate-45">+</span>
                </summary>
                <p className="mt-2 max-w-3xl text-sm text-mist">{answer}</p>
              </details>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
