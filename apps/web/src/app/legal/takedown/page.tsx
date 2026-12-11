import type { Metadata } from "next";
import { COMPANY } from "@/lib/company";

export const metadata: Metadata = { title: "Signaler un contenu illicite" };

export default async function TakedownPage({ searchParams }: { searchParams: Promise<{ sent?: string; error?: string }> }) {
  const { sent, error } = await searchParams;
  const field = "mt-1 w-full rounded-xl border border-white/10 bg-ink-950 px-3 py-2.5 outline-none focus:border-amber";
  return (
    <>
      <h1>Signaler un contenu illicite</h1>
      <p>
        Notification au titre de l'article 6 de la LCEN et de l'article 16 du règlement européen sur les services numériques (DSA). Pour un simple
        signalement, utilisez le bouton « Signaler » sous le contenu.
      </p>
      {sent ? (
        <p role="status" className="glass mt-6 rounded-card p-5">
          <strong>Notification reçue.</strong> Nous l'examinons sans délai et vous répondons par e-mail. L'auteur du contenu en sera informé.
        </p>
      ) : (
        <form action="/api/takedown" method="post" className="mt-6 space-y-4 text-sm">
          {error && <p role="alert" className="rounded-xl bg-white/10 px-4 py-3">{error}</p>}
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">Nom ou société<input name="name" required className={field} /></label>
            <label className="block">E-mail<input name="email" type="email" required className={field} /></label>
          </div>
          <label className="block">Contenu concerné sur Davimaxx (lien ou titre)<input name="contentUrl" required className={field} placeholder="https://music.davimaxx.com/…" /></label>
          <label className="block">Votre œuvre ou le droit atteint<input name="work" required className={field} placeholder="Titre, auteur, date, numéro ISWC/ISRC…" /></label>
          <label className="block">Pourquoi ce contenu est illicite<textarea name="reason" required minLength={20} rows={5} className={field} /></label>
          <label className="flex items-start gap-2"><input type="checkbox" name="goodFaith" required className="mt-1" />Je déclare agir de bonne foi.</label>
          <label className="flex items-start gap-2"><input type="checkbox" name="accurate" required className="mt-1" />Je certifie que ces informations sont exactes et complètes.</label>
          <button className="btn brand-gradient rounded-xl px-5 py-2.5 font-semibold">Envoyer la notification</button>
          <p className="text-xs text-mist">Une notification abusive peut engager votre responsabilité. Vous pouvez aussi écrire à <a href={`mailto:${COMPANY.legalEmail}`}>{COMPANY.legalEmail}</a>.</p>
        </form>
      )}
    </>
  );
}
