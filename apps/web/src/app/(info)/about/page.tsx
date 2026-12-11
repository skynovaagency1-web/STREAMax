import Link from "next/link";
import type { Metadata } from "next";
import { CREATOR_SHARE } from "@davimax/core";
import { InfoHero } from "@/components/info/Hero";
import { COMPANY } from "@/lib/company";
import { pickLang, tr } from "@/lib/lang";

export const metadata: Metadata = { title: "About us", description: "Davimaxx is a music and film streaming platform by Davi Group, France, built for independent artists and filmmakers." };

export default async function AboutPage({ searchParams }: { searchParams: Promise<{ lang?: string }> }) {
  const lang = pickLang((await searchParams).lang);
  const t = (en: string, fr: string) => tr(lang, en, fr);
  const q = lang === "fr" ? "?lang=fr" : "";
  const share = Math.round(CREATOR_SHARE * 100);

  const values = [
    [t("Creators first", "Les créateurs d'abord"), t(`Artists and filmmakers keep ${share}% of what their work earns, paid every month.`, `Les artistes et cinéastes gardent ${share} % de ce que leurs œuvres rapportent, versés chaque mois.`)],
    [t("Open to the world", "Ouvert au monde"), t("From Paris to Lagos, Abidjan, Kinshasa or Montréal: creators from any country can join.", "De Paris à Lagos, Abidjan, Kinshasa ou Montréal : les créateurs de tous les pays peuvent nous rejoindre.")],
    [t("Fair and legal", "Juste et légal"), t("Every creator is verified and every title is checked for rights before it goes live.", "Chaque créateur est vérifié et chaque titre est contrôlé avant sa mise en ligne.")],
    [t("Free to start", "Gratuit pour commencer"), t("Watch and listen for free with ads, or go ad-free with a subscription.", "Regardez et écoutez gratuitement avec publicité, ou sans publicité avec un abonnement.")],
  ];

  return (
    <div className="space-y-8">
      <InfoHero
        label={t("About us", "À propos")}
        title={t("Stories and sounds from independent creators", "Des histoires et des sons de créateurs indépendants")}
        intro={t(
          "Davimaxx is a streaming home for independent music and cinema, made in France by Davi Group. Two services, one account.",
          "Davimaxx est une plateforme de streaming pour la musique et le cinéma indépendants, créée en France par Davi Group. Deux services, un seul compte.",
        )}
      />

      <div className="grid gap-6 md:grid-cols-2">
        <Link href="/music" className="glass group rounded-card p-7 transition hover:bg-white/5">
          <p className="label">Davimaxx Music</p>
          <h2 className="font-display mt-2 text-3xl font-semibold">{t("Listen", "Écouter")}</h2>
          <p className="mt-2 text-mist">{t("Independent artists, free classics, playlists and a karaoke booth. music.davimaxx.com", "Artistes indépendants, grands classiques libres, playlists et cabine karaoké. music.davimaxx.com")}</p>
          <p className="mt-4 text-sm group-hover:text-white">{t("Open Music →", "Ouvrir Music →")}</p>
        </Link>
        <Link href="/" className="glass group rounded-card p-7 transition hover:bg-white/5">
          <p className="label">Davimaxx TV</p>
          <h2 className="font-display mt-2 text-3xl font-semibold">{t("Watch", "Regarder")}</h2>
          <p className="mt-2 text-mist">{t("Films and series from independent filmmakers, to stream, rent or buy. tv.davimaxx.com", "Films et séries de cinéastes indépendants, en streaming, location ou achat. tv.davimaxx.com")}</p>
          <p className="mt-4 text-sm group-hover:text-white">{t("Open TV →", "Ouvrir TV →")}</p>
        </Link>
      </div>

      <section className="glass rounded-card p-7 sm:p-10">
        <h2 className="font-display text-3xl font-semibold">{t("What we stand for", "Nos engagements")}</h2>
        <dl className="mt-6 grid gap-6 sm:grid-cols-2">
          {values.map(([title, text]) => (
            <div key={title} className="border-l border-white/15 pl-4">
              <dt className="font-semibold">{title}</dt>
              <dd className="mt-1 text-sm text-mist">{text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="grid gap-6 md:grid-cols-[1.3fr_1fr]">
        <section className="glass rounded-card p-7">
          <h2 className="font-display text-2xl font-semibold">{t("Are you an artist or filmmaker?", "Vous êtes artiste ou cinéaste ?")}</h2>
          <p className="mt-2 text-mist">{t("Put your music or films on Davimaxx, wherever you live. We check your account, then you publish and get paid.", "Publiez votre musique ou vos films sur Davimaxx, où que vous viviez. Nous vérifions votre compte, puis vous publiez et êtes payé.")}</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href={`/join${q}`} className="btn brand-gradient rounded-full px-5 py-2.5 text-sm font-semibold text-on-accent">{t("Apply now", "Postuler")}</Link>
            <Link href={`/creators${q}`} className="rounded-full border border-white/20 px-5 py-2.5 text-sm hover:bg-white/5">{t("How it works", "Comment ça marche")}</Link>
          </div>
        </section>
        <section className="glass rounded-card p-7 text-sm">
          <h2 className="font-display text-2xl font-semibold">{t("The company", "La société")}</h2>
          <dl className="mt-3 space-y-1.5 text-mist">
            <div><dt className="inline text-white">{COMPANY.name}</dt>{COMPANY.legalForm.startsWith("[") ? "" : `, ${COMPANY.legalForm}`}</div>
            {!COMPANY.address.startsWith("[") && <div>{COMPANY.address}</div>}
            {!COMPANY.rcs.startsWith("[") && <div>{COMPANY.rcs}</div>}
            <div>{t("France", "France")}</div>
            <div><a className="underline decoration-white/30 underline-offset-4 hover:text-white" href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a></div>
          </dl>
          <p className="mt-4"><Link href={`/contact${q}`} className="hover:text-white">{t("Contact us →", "Nous contacter →")}</Link></p>
        </section>
      </div>
    </div>
  );
}
