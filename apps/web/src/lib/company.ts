/**
 * Legal identity of the publisher, shown in the mentions légales, privacy policy and terms.
 * Fill in the values marked "à compléter" (they come from the Kbis extract of Davi Group).
 * These are public details, not secrets, so they live in the code.
 */
const TODO = "[à compléter]";

export const COMPANY = {
  name: "Davi Group",
  legalForm: process.env.NEXT_PUBLIC_COMPANY_FORM ?? TODO, // e.g. SAS
  capital: process.env.NEXT_PUBLIC_COMPANY_CAPITAL ?? TODO, // e.g. 1 000 €
  rcs: process.env.NEXT_PUBLIC_COMPANY_RCS ?? TODO, // e.g. RCS Paris 123 456 789
  vat: process.env.NEXT_PUBLIC_COMPANY_VAT ?? TODO, // FR + 11 digits
  address: process.env.NEXT_PUBLIC_COMPANY_ADDRESS ?? TODO,
  director: process.env.NEXT_PUBLIC_COMPANY_DIRECTOR ?? TODO, // directeur de la publication
  email: process.env.NEXT_PUBLIC_COMPANY_EMAIL ?? "contact@davimaxx.com",
  privacyEmail: process.env.NEXT_PUBLIC_PRIVACY_EMAIL ?? "privacy@davimaxx.com",
  legalEmail: process.env.NEXT_PUBLIC_LEGAL_EMAIL ?? "legal@davimaxx.com",
  mediator: process.env.NEXT_PUBLIC_CONSUMER_MEDIATOR ?? TODO, // médiateur de la consommation
};

export const HOSTS = [
  { name: "Cloudflare, Inc.", role: "Hébergement du site et des vidéos (Workers, Stream, R2)", address: "101 Townsend St, San Francisco, CA 94107, États-Unis" },
  { name: "Supabase, Inc.", role: "Base de données et comptes (région UE)", address: "970 Toa Payoh North #07-04, Singapour 318992" },
  { name: "Stripe Payments Europe, Ltd.", role: "Paiements et versements aux créateurs", address: "1 Grand Canal Street Lower, Dublin 2, Irlande" },
];

export const LEGAL_UPDATED = "4 décembre 2026";
