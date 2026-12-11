/**
 * Recruiting creators worldwide: for each country, what tax number to ask for, which currency they
 * are paid in, and how the money gets there.
 *
 * Davi Group is a French company, so with Stripe Connect it can pay creators in the EEA, the UK,
 * the US, Canada and Switzerland in their own currency (Stripe "cross-border payouts").
 * Anywhere else, Stripe Connect can't pay directly: use Stripe Global Payouts (France is in private
 * preview, ask Stripe for access) or a bank / Wise transfer, done by hand each month.
 * Source: docs.stripe.com/connect/cross-border-payouts and docs.stripe.com/global-payouts (Dec 2026).
 *
 * Exchange rates below are examples only, for the calculator. Update them before relying on a result.
 */

export type PayoutRoute = "stripe" | "manual";
export type TaxZone = "france" | "eu" | "outside_eu";

export interface CountryInfo {
  code: string;
  name: string;
  nameFr: string;
  currency: string;
  /** Example rate: 1 EUR = rate × currency. */
  eurRate: number;
  zone: TaxZone;
  route: PayoutRoute;
  /** Local name of the tax number to ask for. */
  taxId: string;
}

const C = (code: string, name: string, nameFr: string, currency: string, eurRate: number, zone: TaxZone, route: PayoutRoute, taxId: string): CountryInfo =>
  ({ code, name, nameFr, currency, eurRate, zone, route, taxId });

export const COUNTRIES: CountryInfo[] = [
  C("FR", "France", "France", "EUR", 1, "france", "stripe", "Numéro fiscal, or SIRET if self-employed / company"),
  // European Union (EEA): Stripe pays in EUR or local currency.
  C("BE", "Belgium", "Belgique", "EUR", 1, "eu", "stripe", "Numéro national / BCE number"),
  C("DE", "Germany", "Allemagne", "EUR", 1, "eu", "stripe", "Steuer-ID (and USt-IdNr if VAT registered)"),
  C("ES", "Spain", "Espagne", "EUR", 1, "eu", "stripe", "NIF / NIE"),
  C("IT", "Italy", "Italie", "EUR", 1, "eu", "stripe", "Codice fiscale (and Partita IVA)"),
  C("NL", "Netherlands", "Pays-Bas", "EUR", 1, "eu", "stripe", "BSN (and BTW number)"),
  C("PT", "Portugal", "Portugal", "EUR", 1, "eu", "stripe", "NIF"),
  C("IE", "Ireland", "Irlande", "EUR", 1, "eu", "stripe", "PPS number"),
  C("LU", "Luxembourg", "Luxembourg", "EUR", 1, "eu", "stripe", "Matricule national"),
  C("AT", "Austria", "Autriche", "EUR", 1, "eu", "stripe", "Steuernummer"),
  C("PL", "Poland", "Pologne", "PLN", 4.25, "eu", "stripe", "PESEL / NIP"),
  C("SE", "Sweden", "Suède", "SEK", 11.2, "eu", "stripe", "Personnummer"),
  C("DK", "Denmark", "Danemark", "DKK", 7.46, "eu", "stripe", "CPR number"),
  C("RO", "Romania", "Roumanie", "RON", 5.0, "eu", "stripe", "CNP / CIF"),
  C("GR", "Greece", "Grèce", "EUR", 1, "eu", "stripe", "AFM"),
  // Outside the EU, Stripe still pays directly.
  C("GB", "United Kingdom", "Royaume-Uni", "GBP", 0.86, "outside_eu", "stripe", "UTR or National Insurance number"),
  C("CH", "Switzerland", "Suisse", "CHF", 0.94, "outside_eu", "stripe", "AHV / AVS number"),
  C("US", "United States", "États-Unis", "USD", 1.15, "outside_eu", "stripe", "SSN or EIN"),
  C("CA", "Canada", "Canada", "CAD", 1.6, "outside_eu", "stripe", "SIN or Business Number"),
  C("NO", "Norway", "Norvège", "NOK", 11.7, "outside_eu", "stripe", "Fødselsnummer"),
  // Africa, Caribbean, rest of the world: paid by hand (bank / Wise / Global Payouts once enabled).
  C("NG", "Nigeria", "Nigeria", "NGN", 1700, "outside_eu", "manual", "TIN (FIRS)"),
  C("GH", "Ghana", "Ghana", "GHS", 13, "outside_eu", "manual", "Ghana Card number (TIN)"),
  C("CI", "Côte d'Ivoire", "Côte d'Ivoire", "XOF", 655.957, "outside_eu", "manual", "NCC (numéro de compte contribuable)"),
  C("SN", "Senegal", "Sénégal", "XOF", 655.957, "outside_eu", "manual", "NINEA"),
  C("CM", "Cameroon", "Cameroun", "XAF", 655.957, "outside_eu", "manual", "NIU (numéro d'identifiant unique)"),
  C("CD", "DR Congo", "RD Congo", "CDF", 3300, "outside_eu", "manual", "NIF"),
  C("CG", "Republic of the Congo", "Congo-Brazzaville", "XAF", 655.957, "outside_eu", "manual", "NIU"),
  C("BJ", "Benin", "Bénin", "XOF", 655.957, "outside_eu", "manual", "IFU"),
  C("TG", "Togo", "Togo", "XOF", 655.957, "outside_eu", "manual", "NIF"),
  C("ML", "Mali", "Mali", "XOF", 655.957, "outside_eu", "manual", "NIF"),
  C("BF", "Burkina Faso", "Burkina Faso", "XOF", 655.957, "outside_eu", "manual", "IFU"),
  C("GA", "Gabon", "Gabon", "XAF", 655.957, "outside_eu", "manual", "NIF"),
  C("KE", "Kenya", "Kenya", "KES", 150, "outside_eu", "manual", "KRA PIN"),
  C("ZA", "South Africa", "Afrique du Sud", "ZAR", 20.5, "outside_eu", "manual", "SARS tax number"),
  C("MA", "Morocco", "Maroc", "MAD", 10.7, "outside_eu", "manual", "IF / ICE"),
  C("TN", "Tunisia", "Tunisie", "TND", 3.4, "outside_eu", "manual", "Matricule fiscal"),
  C("DZ", "Algeria", "Algérie", "DZD", 150, "outside_eu", "manual", "NIF"),
  C("HT", "Haiti", "Haïti", "HTG", 150, "outside_eu", "manual", "NIF"),
  C("JM", "Jamaica", "Jamaïque", "JMD", 180, "outside_eu", "manual", "TRN"),
  C("BR", "Brazil", "Brésil", "BRL", 6.3, "outside_eu", "manual", "CPF / CNPJ"),
  C("IN", "India", "Inde", "INR", 98, "outside_eu", "manual", "PAN"),
  C("AU", "Australia", "Australie", "AUD", 1.75, "outside_eu", "manual", "TFN or ABN"),
  C("JP", "Japan", "Japon", "JPY", 175, "outside_eu", "manual", "My Number"),
];

/** Fallback for a country not in the list: reviewed by hand. */
export const OTHER_COUNTRY: CountryInfo = C("XX", "Other country", "Autre pays", "EUR", 1, "outside_eu", "manual", "Local tax number");

export function countryInfo(codeOrName: string | undefined): CountryInfo {
  if (!codeOrName) return OTHER_COUNTRY;
  const v = codeOrName.trim().toLowerCase();
  return COUNTRIES.find((c) => c.code.toLowerCase() === v || c.name.toLowerCase() === v || c.nameFr.toLowerCase() === v) ?? OTHER_COUNTRY;
}

export const ROUTE_INFO: Record<PayoutRoute, { label: string; help: string }> = {
  stripe: {
    label: "Paid by Stripe",
    help: "Stripe Connect pays them every month in their own currency. Stripe checks their ID and bank account too.",
  },
  manual: {
    label: "Paid by bank transfer",
    help: "Stripe can't pay this country directly from France. Pay by international bank transfer or Wise each month, or ask Stripe for Global Payouts (France is in private preview). Keep the bank details and proof of each payment.",
  },
};

/** Tax paperwork to ask for, by where the creator pays tax. */
export const TAX_PAPERWORK: Record<TaxZone, string[]> = {
  france: [
    "Numéro fiscal (individual) or SIRET (auto-entrepreneur or company)",
    "VAT number if the company charges VAT",
  ],
  eu: [
    "Local tax number, and EU VAT number if registered (Davimaxx checks it on the EU VIES site)",
    "Certificate of tax residence if they want France to apply the tax treaty",
  ],
  outside_eu: [
    "Local tax number",
    "Certificate of tax residence (French form 5000, stamped by their tax office) so the tax treaty applies",
    "Ask the accountant: France can hold back tax on royalties paid abroad unless a treaty says otherwise",
  ],
};

/** Convert cents in EUR to the creator's currency (example rate), in minor units ×100. */
export function toLocal(eurCents: number, info: CountryInfo, rate = info.eurRate): number {
  return Math.round(eurCents * rate);
}
