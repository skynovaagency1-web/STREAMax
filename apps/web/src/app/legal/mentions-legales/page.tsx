import type { Metadata } from "next";
import { COMPANY, HOSTS, LEGAL_UPDATED } from "@/lib/company";

export const metadata: Metadata = { title: "Mentions légales" };

export default function MentionsLegales() {
  return (
    <>
      <h1>Mentions légales</h1>
      <p>Mise à jour : {LEGAL_UPDATED}. Informations prévues par l'article 6 III de la loi n° 2004-575 du 21 juin 2004 (LCEN).</p>

      <h2>Éditeur</h2>
      <p>
        Davimaxx Music (music.davimaxx.com) et Davimaxx TV (tv.davimaxx.com) sont édités par <strong>{COMPANY.name}</strong>, {COMPANY.legalForm} au capital de{" "}
        {COMPANY.capital}, immatriculée sous le numéro {COMPANY.rcs}, TVA intracommunautaire {COMPANY.vat}, dont le siège est situé {COMPANY.address}.
      </p>
      <p>Contact : <a href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a></p>
      <p>Directeur de la publication : {COMPANY.director}.</p>

      <h2>Hébergement</h2>
      <ul>
        {HOSTS.map((h) => (
          <li key={h.name}><strong>{h.name}</strong> · {h.role} · {h.address}</li>
        ))}
      </ul>

      <h2>Contenus publiés par les créateurs</h2>
      <p>
        Pour les musiques, films et séries mis en ligne par les créateurs, {COMPANY.name} agit en qualité d'hébergeur. Tout contenu illicite peut être signalé
        avec le bouton « Signaler » ou le <a href="/legal/takedown">formulaire de notification</a>. Les signalements sont traités sans délai.
      </p>

      <h2>Propriété intellectuelle</h2>
      <p>
        La marque Davimaxx, le site et ses éléments graphiques appartiennent à {COMPANY.name}. Les œuvres diffusées restent la propriété de leurs auteurs et
        ayants droit. Les œuvres du domaine public et sous licence Creative Commons sont créditées sur leur page.
      </p>
    </>
  );
}
