import type { Metadata } from "next";
import { COMPANY, HOSTS, LEGAL_UPDATED } from "@/lib/company";

export const metadata: Metadata = { title: "Politique de confidentialité" };

const DATA = [
  ["Compte", "E-mail, nom affiché, mot de passe (chiffré)", "Exécution du contrat", "Durée du compte, puis 3 ans"],
  ["Abonnements et achats", "Offre, locations, achats, pourboires (les cartes sont gérées par Stripe)", "Exécution du contrat, obligation légale", "10 ans (pièces comptables)"],
  ["Créateurs", "Identité, IPI SACEM, coordonnées de versement (chez Stripe), relevés mensuels", "Exécution du contrat, obligation légale", "Durée du compte, puis 10 ans pour la comptabilité"],
  ["Écoute et visionnage", "Titres lus, favoris, playlists, abonnements à des artistes", "Exécution du contrat, intérêt légitime (recommandations)", "Durée du compte"],
  ["Contrôle parental", "Limite d'âge et code PIN (haché)", "Exécution du contrat", "Jusqu'à désactivation"],
  ["Signalements", "Contenu signalé, motif, notifiant", "Obligation légale (LCEN, DSA)", "1 an après traitement"],
] as const;

export default function PrivacyPage() {
  return (
    <>
      <h1>Politique de confidentialité</h1>
      <p>Mise à jour : {LEGAL_UPDATED}. Conforme au Règlement (UE) 2016/679 (RGPD) et à la loi Informatique et Libertés.</p>

      <h2>Responsable du traitement</h2>
      <p>
        {COMPANY.name}, {COMPANY.address}. Contact pour vos données : <a href={`mailto:${COMPANY.privacyEmail}`}>{COMPANY.privacyEmail}</a>.
      </p>

      <h2>Données, finalités, bases légales et durées</h2>
      <table>
        <thead>
          <tr><th>Usage</th><th>Données</th><th>Base légale</th><th>Durée</th></tr>
        </thead>
        <tbody>
          {DATA.map(([use, data, basis, life]) => (
            <tr key={use}><td>{use}</td><td>{data}</td><td>{basis}</td><td>{life}</td></tr>
          ))}
        </tbody>
      </table>
      <p>Nous ne vendons pas vos données. Aucune publicité personnalisée n'est affichée sans votre accord.</p>

      <h2>Destinataires et sous-traitants</h2>
      <ul>
        {HOSTS.map((h) => (
          <li key={h.name}><strong>{h.name}</strong> : {h.role}.</li>
        ))}
        <li><strong>SACEM</strong> : relevés de diffusion des œuvres déclarées, pour la répartition des droits d'auteur.</li>
      </ul>
      <p>
        Certains prestataires sont établis aux États-Unis. Les transferts sont encadrés par le Data Privacy Framework UE–États-Unis ou par les clauses
        contractuelles types de la Commission européenne. La base de données est hébergée dans l'Union européenne.
      </p>

      <h2>Vos droits</h2>
      <p>
        Vous pouvez demander l'accès, la rectification, l'effacement, la portabilité ou la limitation de vos données, vous opposer à un traitement fondé sur
        l'intérêt légitime, et donner des directives sur leur sort après votre décès. Écrivez à{" "}
        <a href={`mailto:${COMPANY.privacyEmail}`}>{COMPANY.privacyEmail}</a> ; nous répondons sous un mois. Vous pouvez aussi saisir la CNIL (
        <a href="https://www.cnil.fr/fr/plaintes" rel="noreferrer" target="_blank">cnil.fr/plaintes</a>).
      </p>

      <h2>Mineurs</h2>
      <p>
        Un compte est réservé aux personnes de 15 ans et plus (article 45 de la loi Informatique et Libertés). En dessous, l'accord d'un parent est nécessaire.
        Le contrôle parental permet de limiter les contenus selon la signalétique française.
      </p>

      <h2>Sécurité</h2>
      <p>Connexions chiffrées (HTTPS), accès aux données limité par des règles par utilisateur, codes PIN et mots de passe jamais stockés en clair.</p>
    </>
  );
}
