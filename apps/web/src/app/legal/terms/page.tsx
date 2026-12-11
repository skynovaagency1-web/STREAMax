import type { Metadata } from "next";
import { CREATOR_LICENCE_VERSION, RENTAL_HOURS } from "@davimax/core";
import { COMPANY, LEGAL_UPDATED } from "@/lib/company";

export const metadata: Metadata = { title: "Conditions d'utilisation et de vente" };

export default function TermsPage() {
  return (
    <>
      <h1>Conditions générales d'utilisation et de vente</h1>
      <p>Mise à jour : {LEGAL_UPDATED}. Ces conditions s'appliquent à Davimaxx Music et Davimaxx TV, édités par {COMPANY.name}.</p>

      <h2>1. Le service</h2>
      <p>
        Davimaxx permet d'écouter de la musique et de regarder des films et des séries, gratuitement avec publicité ou avec un abonnement, et de louer ou acheter
        certains titres. Un seul compte donne accès aux deux services.
      </p>

      <h2>2. Compte</h2>
      <p>Vous devez avoir 15 ans ou plus, ou l'accord d'un parent. Vous êtes responsable de vos identifiants. Un compte est personnel.</p>

      <h2>3. Prix, abonnements et résiliation</h2>
      <p>
        Les prix sont affichés en euros TTC. Les abonnements sont mensuels, renouvelés automatiquement, et résiliables à tout moment depuis votre compte ; la
        résiliation prend effet à la fin de la période payée. Une location donne accès au titre pendant {RENTAL_HOURS} heures après le paiement ; un achat donne
        un accès en streaming tant que le titre reste disponible sur Davimaxx.
      </p>

      <h2>4. Droit de rétractation</h2>
      <p>
        Pour un contenu numérique fourni immédiatement, vous acceptez expressément que la lecture commence avant la fin du délai de 14 jours et reconnaissez
        perdre votre droit de rétractation dès le début de la lecture (article L221-28 13° du Code de la consommation). Pour un abonnement non encore utilisé,
        vous pouvez vous rétracter dans les 14 jours.
      </p>

      <h2>5. Règles de contenu</h2>
      <p>
        Sont interdits les contenus contrefaisants, haineux, violents envers des personnes, pédopornographiques, faisant l'apologie du terrorisme, ou contraires à
        la loi. Chaque contenu porte une signalétique d'âge (Tous publics, -10, -12, -16, -18). Tout utilisateur peut signaler un contenu ; l'équipe de
        modération peut le retirer et suspendre le compte concerné.
      </p>

      <h2 id="createurs">6. Conditions créateurs (licence {CREATOR_LICENCE_VERSION})</h2>
      <h3>Vos droits</h3>
      <p>
        En publiant, vous déclarez détenir ou contrôler tous les droits nécessaires sur le contenu (enregistrement, composition, paroles, images, musique,
        interprètes) et garantissez {COMPANY.name} contre toute réclamation de tiers à ce sujet. Vous restez propriétaire de vos œuvres.
      </p>
      <h3>Licence non exclusive</h3>
      <p>
        Vous accordez à {COMPANY.name} une licence <strong>non exclusive</strong>, mondiale, pour la durée de mise en ligne, d'héberger, reproduire, encoder,
        diffuser en streaming, vendre et louer le contenu, et d'en utiliser des extraits pour présenter Davimaxx. Vous pouvez retirer un contenu à tout moment ;
        la licence prend fin à son retrait, sauf pour les achats déjà effectués.
      </p>
      <h3>Rémunération : 70 / 30</h3>
      <p>
        Vous recevez <strong>70 %</strong> des revenus nets générés par vos contenus (locations, achats, pourboires et part d'abonnement selon l'écoute),{" "}
        {COMPANY.name} conserve 30 %. Un relevé est disponible chaque mois dans le Studio et les versements sont effectués via Stripe Connect après vérification
        de votre identité.
      </p>
      <h3>SACEM et droits d'auteur</h3>
      <p>
        Si vous êtes membre de la SACEM ou d'une autre société de gestion collective, indiquez votre numéro IPI lors de la mise en ligne. {COMPANY.name} déclare
        les diffusions des œuvres concernées afin que les droits d'auteur soient répartis. Ces droits s'ajoutent à votre part de 70 %.
      </p>
      <h3>Modération</h3>
      <p>Chaque mise en ligne est vérifiée avant publication (droits, signalétique, qualité). Un contenu peut être refusé ou retiré avec une explication.</p>

      <h2>7. Signalement et retrait</h2>
      <p>
        Les titulaires de droits et toute personne peuvent notifier un contenu illicite via le <a href="/legal/takedown">formulaire de notification</a>{" "}
        (article 6 de la LCEN, article 16 du règlement européen sur les services numériques). L'auteur du contenu est informé et peut contester la décision.
      </p>

      <h2>8. Responsabilité</h2>
      <p>
        {COMPANY.name} fait ses meilleurs efforts pour assurer la disponibilité du service mais ne garantit pas une absence d'interruption. Pour les contenus des
        créateurs, {COMPANY.name} a le statut d'hébergeur.
      </p>

      <h2>9. Litiges</h2>
      <p>
        Ces conditions sont soumises au droit français. En cas de litige, contactez d'abord <a href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a>. Vous pouvez
        recourir gratuitement au médiateur de la consommation : {COMPANY.mediator}. À défaut d'accord, les tribunaux français sont compétents.
      </p>
    </>
  );
}
