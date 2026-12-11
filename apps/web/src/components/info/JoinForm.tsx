"use client";

import Link from "next/link";
import { useState } from "react";
import { COUNTRIES, OTHER_COUNTRY, countryInfo } from "@davimax/core/countries";
import type { Lang } from "@/lib/lang";

const input = "mt-1 w-full rounded-2xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm placeholder:text-mist/60 focus:border-white/40 focus:outline-none";

const ERR: Record<string, [string, string]> = {
  name: ["Add your artist or studio name.", "Ajoutez votre nom d'artiste ou de studio."],
  legalName: ["Add your legal name, as on your ID.", "Ajoutez votre nom légal, comme sur votre pièce d'identité."],
  email: ["Check your email address.", "Vérifiez votre adresse e-mail."],
  country: ["Choose your country (or type it under \"Other country\").", "Choisissez votre pays (ou tapez-le sous « Autre pays »)."],
  city: ["Add your city.", "Ajoutez votre ville."],
  bio: ["Tell us about your work in at least 20 characters.", "Présentez votre travail en 20 caractères minimum."],
  links: ["Add at least one link starting with https://", "Ajoutez au moins un lien commençant par https://"],
  age: ["Confirm your age, or that a parent will sign.", "Confirmez votre âge, ou qu'un parent signera."],
  rights: ["Confirm that you own the rights to your work.", "Confirmez que vous détenez les droits de vos œuvres."],
  privacy: ["Accept the privacy policy.", "Acceptez la politique de confidentialité."],
  already: ["This account has already applied. Check your creator dashboard.", "Ce compte a déjà postulé. Consultez votre tableau de bord créateur."],
  save: ["Something went wrong. Please try again.", "Une erreur est survenue. Réessayez."],
  form: ["Something went wrong. Please try again.", "Une erreur est survenue. Réessayez."],
};

/** Join form for artists and filmmakers. Shows what they'll need for their own country as they pick it. */
export function JoinForm({ lang, kind: initialKind, errors }: { lang: Lang; kind: "artist" | "filmmaker"; errors: string[] }) {
  const t = (en: string, fr: string) => (lang === "fr" ? fr : en);
  const [kind, setKind] = useState(initialKind);
  const [code, setCode] = useState("");
  const info = code ? (code === "XX" ? OTHER_COUNTRY : countryInfo(code)) : null;
  const err = new Set(errors);
  const sorted = [...COUNTRIES].sort((a, b) => (lang === "fr" ? a.nameFr.localeCompare(b.nameFr, "fr") : a.name.localeCompare(b.name, "en")));
  const msg = (k: string) => err.has(k) && <span className="mt-1 block text-xs text-[#e8b9ab]">{t(...ERR[k])}</span>;

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1.5fr_1fr]">
      <form action="/api/join" method="post" className="glass space-y-5 rounded-card p-6 sm:p-8">
        <input type="hidden" name="lang" value={lang} />
        <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
        {["already", "save", "form"].filter((k) => err.has(k)).map((k) => (
          <p key={k} className="rounded-2xl border border-[#c98b7a]/40 bg-[#c98b7a]/10 px-4 py-3 text-sm">{t(...ERR[k])}</p>
        ))}
        {errors.length > 0 && !["already", "save", "form"].some((k) => err.has(k)) && (
          <p className="rounded-2xl border border-[#d9b27c]/40 bg-[#d9b27c]/10 px-4 py-3 text-sm">{t("A few things need fixing below. Please fill the form in again.", "Quelques points sont à corriger ci-dessous. Merci de remplir à nouveau le formulaire.")}</p>
        )}

        <fieldset>
          <legend className="text-sm">{t("I am", "Je suis")}</legend>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {(["artist", "filmmaker"] as const).map((k) => (
              <label key={k} className={`cursor-pointer rounded-2xl border px-4 py-3 text-sm transition ${kind === k ? "border-white/40 bg-white/10" : "border-white/15 hover:bg-white/5"}`}>
                <input type="radio" name="kind" value={k} checked={kind === k} onChange={() => setKind(k)} className="sr-only" />
                <span className="block font-semibold">{k === "artist" ? t("♪ A music artist", "♪ Artiste musical") : t("▶ A filmmaker", "▶ Cinéaste")}</span>
                <span className="text-xs text-mist">{k === "artist" ? t("Songs, albums, beats", "Titres, albums, beats") : t("Films, series, shorts", "Films, séries, courts métrages")}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm">{kind === "artist" ? t("Artist name", "Nom d'artiste") : t("Name or studio name", "Nom ou nom du studio")}
            <input name="name" required maxLength={80} className={input} />{msg("name")}
          </label>
          <label className="block text-sm">{t("Legal name (as on your ID)", "Nom légal (comme sur la pièce d'identité)")}
            <input name="legalName" required maxLength={120} className={input} autoComplete="name" />{msg("legalName")}
          </label>
          <label className="block text-sm">{t("Email", "E-mail")}
            <input name="email" type="email" required className={input} autoComplete="email" />{msg("email")}
          </label>
          <label className="block text-sm">{t("Country you live and pay tax in", "Pays de résidence fiscale")}
            <select name="country" required value={code} onChange={(e) => setCode(e.target.value)} className={`${input} bg-[#1b1512]`}>
              <option value="" disabled>{t("Choose…", "Choisir…")}</option>
              {sorted.map((c) => <option key={c.code} value={c.code}>{lang === "fr" ? c.nameFr : c.name}</option>)}
              <option value="XX">{t("Other country", "Autre pays")}</option>
            </select>
            {msg("country")}
          </label>
          {code === "XX" && (
            <label className="block text-sm sm:col-span-2">{t("Which country?", "Quel pays ?")}
              <input name="countryOther" required maxLength={80} className={input} />
            </label>
          )}
          <label className="block text-sm">{t("City", "Ville")}
            <input name="city" required maxLength={80} className={input} />{msg("city")}
          </label>
          <label className="block text-sm">{t("Genres (comma separated)", "Genres (séparés par des virgules)")}
            <input name="genres" maxLength={200} placeholder={kind === "artist" ? "Afrobeats, Soul" : t("Drama, Documentary", "Drame, Documentaire")} className={input} />
          </label>
        </div>

        <label className="block text-sm">{kind === "artist" ? t("About your music", "Votre musique") : t("About your films", "Vos films")}
          <textarea name="bio" required minLength={20} maxLength={1200} rows={4} className={input}
            placeholder={kind === "artist" ? t("Who you are, your sound, releases so far…", "Qui vous êtes, votre son, vos sorties…") : t("Who you are, your films, festivals, awards…", "Qui vous êtes, vos films, festivals, prix…")} />
          {msg("bio")}
        </label>

        <fieldset>
          <legend className="text-sm">{t("Links to your work (at least one)", "Liens vers votre travail (au moins un)")}</legend>
          <div className="mt-1 grid gap-2 sm:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <input key={i} name={`link${i}`} type="url" required={i === 1} placeholder={["https://instagram.com/…", "https://youtube.com/…", kind === "artist" ? "https://soundcloud.com/…" : "https://vimeo.com/…"][i - 1]} className={input.replace("mt-1 ", "")} aria-label={`${t("Link", "Lien")} ${i}`} />
            ))}
          </div>
          {msg("links")}
        </fieldset>

        <div className="space-y-3 border-t border-white/10 pt-4 text-sm">
          <label className="flex gap-3"><input type="checkbox" name="age" required className="mt-1 accent-[#cdb69e]" />
            <span>{t("I am 18 or over, or a parent / legal guardian will sign the agreement with me.", "J'ai 18 ans ou plus, ou un parent / tuteur légal signera le contrat avec moi.")}{msg("age")}</span>
          </label>
          <label className="flex gap-3"><input type="checkbox" name="rights" required className="mt-1 accent-[#cdb69e]" />
            <span>{kind === "artist"
              ? t("I own or control the recordings and songs I will upload, and any samples are cleared.", "Je détiens ou contrôle les enregistrements et les chansons que je publierai, et les samples sont autorisés.")
              : t("I own the films I will upload, with signed releases and licences for actors and music.", "Je détiens les films que je publierai, avec les autorisations des acteurs et les licences musicales.")}{msg("rights")}</span>
          </label>
          <label className="flex gap-3"><input type="checkbox" name="privacy" required className="mt-1 accent-[#cdb69e]" />
            <span>{t("I accept that Davimaxx keeps my details to check my account and pay me. ", "J'accepte que Davimaxx conserve mes informations pour vérifier mon compte et me payer. ")}
              <Link href="/legal/privacy" className="underline decoration-white/30 underline-offset-4 hover:text-white">{t("Privacy policy", "Politique de confidentialité")}</Link>{msg("privacy")}</span>
          </label>
        </div>

        <button className="btn brand-gradient w-full rounded-full px-6 py-3 text-sm font-semibold text-on-accent sm:w-auto">{t("Send my application", "Envoyer ma candidature")}</button>
        <p className="text-xs text-mist">{t("No documents yet: once we've read your application, we'll send you a secure link to upload them.", "Pas encore de documents : après lecture de votre candidature, nous vous enverrons un lien sécurisé pour les déposer.")}</p>
      </form>

      <aside className="space-y-4 lg:sticky lg:top-4" aria-live="polite">
        <section className="glass rounded-card p-6">
          <p className="label">{t("What you'll need", "Ce qu'il vous faudra")}</p>
          <h2 className="font-display mt-1 text-2xl font-semibold">
            {info ? (code === "XX" ? t("For your country", "Pour votre pays") : lang === "fr" ? info.nameFr : info.name) : t("Pick your country", "Choisissez votre pays")}
          </h2>
          <ul className="mt-3 space-y-2 text-sm text-mist">
            <li>• {t("A valid passport, ID card or residence permit", "Un passeport, une carte d'identité ou un titre de séjour valide")}</li>
            <li>• {kind === "artist"
              ? t("Proof you own your music: release letter from any former label, sample clearances, split sheets", "La preuve que la musique est à vous : lettre de libération d'un ancien label, autorisations de samples, répartition des droits")
              : t("Chain of title: producer agreement, actor releases, music licences", "La chaîne des droits : contrat de production, autorisations des acteurs, licences musicales")}</li>
            {info && <li>• {t("Your tax number", "Votre numéro fiscal")}: <span className="text-white">{info.taxId}</span></li>}
            {info && info.zone === "france" && <li>• {t("VAT number if your company charges VAT", "Numéro de TVA si votre société facture la TVA")}</li>}
            {info && info.zone !== "france" && <li>• {t("A certificate of tax residence from your tax office (French form 5000), so you aren't taxed twice", "Une attestation de résidence fiscale de votre centre des impôts (formulaire 5000), pour ne pas être imposé deux fois")}</li>}
            <li>• {t("A bank account in your name (or your company's)", "Un compte bancaire à votre nom (ou à celui de votre société)")}</li>
          </ul>
        </section>
        {info && (
          <section className="glass rounded-card p-6">
            <p className="label">{t("How you'll be paid", "Comment vous serez payé")}</p>
            <p className="font-display mt-1 text-xl font-semibold">
              {info.route === "stripe" ? t(`By Stripe, in ${info.currency}`, `Par Stripe, en ${info.currency}`) : t(`By bank transfer, in ${code === "XX" ? "your currency" : info.currency}`, `Par virement, en ${code === "XX" ? "votre devise" : info.currency}`)}
            </p>
            <p className="mt-2 text-sm text-mist">
              {info.route === "stripe"
                ? t("Every month, straight to your bank. Stripe checks your ID and bank account when you set up payouts.", "Chaque mois, directement sur votre compte. Stripe vérifie votre identité et votre compte bancaire à l'activation.")
                : t("Every month by international transfer. Your bank may charge a small fee to receive it.", "Chaque mois par virement international. Votre banque peut facturer de petits frais de réception.")}
            </p>
          </section>
        )}
      </aside>
    </div>
  );
}
