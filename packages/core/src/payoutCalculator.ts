import { CREATOR_SHARE, splitRevenue } from "./revenue";

/**
 * Payout calculator for the admin site: "how much will this artist / filmmaker be paid?"
 *
 * Every euro a creator's work brings in goes through the same steps:
 *   what viewers pay  →  minus VAT (it goes to the tax office)  →  minus card fees
 *   →  net revenue  →  70% creator / 30% Davimaxx.
 * Ads are paid by advertisers without VAT, so only the split applies to them.
 * All maths is in cents (integers) so totals always add up exactly.
 */

export type CalcSource = "subscription" | "ads" | "rental" | "purchase" | "tip";

export const CALC_SOURCE_LABEL: Record<CalcSource, string> = {
  subscription: "Subscriber share",
  ads: "Ads on their titles",
  rental: "Rentals",
  purchase: "Purchases",
  tip: "Tips",
};

export interface PayoutCalcInput {
  /** All subscription money paid this month (VAT included), in euros. */
  subscriptionRevenueEur: number;
  /** Part of subscription money set aside for creator titles, in %. */
  poolPercent: number;
  /** Plays (music) or minutes watched (TV) on every title in the pool this month. */
  totalUsage: number;
  /** This creator's plays or minutes watched. */
  creatorUsage: number;

  adImpressions: number;
  /** Euros earned per 1 000 ads shown. */
  cpmEur: number;

  rentals: number;
  rentalPriceEur: number;
  purchases: number;
  purchasePriceEur: number;
  tips: number;
  tipAverageEur: number;

  /** VAT included in what viewers pay, in % (France: 20). */
  vatPercent: number;
  /** Card fee per payment: percent + fixed euros (Stripe, EU cards: 1.5% + 0.25 €). */
  cardFeePercent: number;
  cardFeeFixedEur: number;

  /** Creator share in % (Davimaxx standard: 70). */
  creatorSharePercent: number;

  /** Cost of sending the payout (Stripe Connect: 0.25% + 0.10 €) and who pays it. */
  payoutFeePercent: number;
  payoutFeeFixedEur: number;
  payoutFeePaidBy: "davimax" | "creator";
  /** Below this, the money is kept and added to next month. */
  minimumPayoutEur: number;

  /** Tax France holds back on royalties paid abroad, in % (0 when a tax treaty or French residence applies). */
  withholdingPercent: number;
  /** Creator's currency and example rate (1 EUR = eurRate × currency). */
  currency: string;
  eurRate: number;
  /** Currency conversion cost when the creator isn't paid in euros, in %. */
  fxFeePercent: number;
}

export const DEFAULT_CALC_INPUT: PayoutCalcInput = {
  subscriptionRevenueEur: 50_000,
  poolPercent: 50,
  totalUsage: 2_000_000,
  creatorUsage: 96_750,
  adImpressions: 40_000,
  cpmEur: 8,
  rentals: 64,
  rentalPriceEur: 3.99,
  purchases: 18,
  purchasePriceEur: 9.99,
  tips: 12,
  tipAverageEur: 3.5,
  vatPercent: 20,
  cardFeePercent: 1.5,
  cardFeeFixedEur: 0.25,
  creatorSharePercent: CREATOR_SHARE * 100,
  payoutFeePercent: 0.25,
  payoutFeeFixedEur: 0.1,
  payoutFeePaidBy: "davimax",
  minimumPayoutEur: 20,
  withholdingPercent: 0,
  currency: "EUR",
  eurRate: 1,
  fxFeePercent: 0,
};

export interface CalcLine {
  source: CalcSource;
  /** What people paid (VAT included for viewers). */
  paidCents: number;
  vatCents: number;
  feeCents: number;
  netCents: number;
  creatorCents: number;
  davimaxCents: number;
}

export interface PayoutCalcResult {
  lines: CalcLine[];
  paidCents: number;
  vatCents: number;
  feeCents: number;
  netCents: number;
  /** Creator share before the payout fee. */
  creatorCents: number;
  davimaxCents: number;
  payoutFeeCents: number;
  /** Tax held back and paid to the French tax office for the creator. */
  withholdingCents: number;
  /** Currency conversion cost, in euro cents. */
  fxFeeCents: number;
  /** What lands in the creator's bank account, in euro cents (0 when under the minimum). */
  payoutCents: number;
  /** Same, in the creator's currency (minor units ×100). */
  payoutLocal: number;
  /** Davimaxx after paying the payout fee if it is on Davimaxx. */
  davimaxKeepsCents: number;
  meetsMinimum: boolean;
  /** This creator's slice of the subscriber pool, 0-1. */
  usageShare: number;
  /** Creator earnings from the subscriber share per 1 000 plays / minutes, in cents. */
  creatorPer1000Cents: number;
}

const cents = (eur: number) => Math.max(0, Math.round((Number.isFinite(eur) ? eur : 0) * 100));
const count = (n: number) => Math.max(0, Math.floor(Number.isFinite(n) ? n : 0));
const pct = (p: number, max = 100) => Math.min(max, Math.max(0, Number.isFinite(p) ? p : 0));

/** VAT inside a VAT-included amount: 120 € at 20% holds 20 € of VAT. */
export function vatIncluded(paidCents: number, vatPercent: number): number {
  const r = pct(vatPercent);
  return Math.round((paidCents * r) / (100 + r));
}

function line(source: CalcSource, paidCents: number, vatCents: number, feeCents: number, sharePercent: number): CalcLine {
  const fee = Math.min(feeCents, paidCents - vatCents);
  const netCents = paidCents - vatCents - fee;
  const { creatorCents, platformCents } = splitRevenue(netCents, pct(sharePercent) / 100);
  return { source, paidCents, vatCents, feeCents: fee, netCents, creatorCents, davimaxCents: platformCents };
}

export function calculatePayout(input: PayoutCalcInput): PayoutCalcResult {
  const share = pct(input.creatorSharePercent);
  const vat = pct(input.vatPercent);
  const feePct = pct(input.cardFeePercent);
  const feeFixed = cents(input.cardFeeFixedEur);
  /** Card fee on a set of identical payments. */
  const cardFees = (n: number, eachCents: number) => (n === 0 ? 0 : Math.round(n * ((eachCents * feePct) / 100 + feeFixed)));
  const sale = (source: CalcSource, n: number, eachCents: number) => {
    const paid = n * eachCents;
    return line(source, paid, vatIncluded(paid, vat), cardFees(n, eachCents), share);
  };

  // Subscriber share: the creator's slice (by plays / minutes) of the pool set aside for creators.
  const total = count(input.totalUsage);
  const mine = Math.min(count(input.creatorUsage), total);
  const usageShare = total > 0 ? mine / total : 0;
  const poolPaid = Math.round(cents(input.subscriptionRevenueEur) * (pct(input.poolPercent) / 100));
  const slicePaid = Math.round(poolPaid * usageShare);
  const sliceVat = vatIncluded(slicePaid, vat);
  // Card fees on subscriptions are a percentage of each payment; the fixed part is spread across all titles.
  const sliceFee = Math.round((slicePaid * feePct) / 100);
  const subscription = line("subscription", slicePaid, sliceVat, sliceFee, share);

  const ads = line("ads", Math.round((count(input.adImpressions) / 1000) * cents(input.cpmEur)), 0, 0, share);

  const lines = [
    subscription,
    ads,
    sale("rental", count(input.rentals), cents(input.rentalPriceEur)),
    sale("purchase", count(input.purchases), cents(input.purchasePriceEur)),
    sale("tip", count(input.tips), cents(input.tipAverageEur)),
  ];

  const sum = (k: keyof Omit<CalcLine, "source">) => lines.reduce((s, l) => s + l[k], 0);
  const creatorCents = sum("creatorCents");
  const davimaxCents = sum("davimaxCents");
  const meetsMinimum = creatorCents > 0 && creatorCents >= cents(input.minimumPayoutEur);
  const payoutFeeCents = meetsMinimum
    ? Math.round((creatorCents * pct(input.payoutFeePercent)) / 100) + cents(input.payoutFeeFixedEur)
    : 0;
  const creatorPays = input.payoutFeePaidBy === "creator";
  const withholdingCents = meetsMinimum ? Math.round((creatorCents * pct(input.withholdingPercent)) / 100) : 0;
  const afterTax = creatorCents - withholdingCents - (creatorPays ? payoutFeeCents : 0);
  const foreign = (input.currency || "EUR").toUpperCase() !== "EUR";
  const fxFeeCents = meetsMinimum && foreign ? Math.round((Math.max(0, afterTax) * pct(input.fxFeePercent)) / 100) : 0;
  const payoutCents = meetsMinimum ? Math.max(0, afterTax - fxFeeCents) : 0;
  const rate = foreign && Number.isFinite(input.eurRate) && input.eurRate > 0 ? input.eurRate : 1;

  return {
    lines,
    paidCents: sum("paidCents"),
    vatCents: sum("vatCents"),
    feeCents: sum("feeCents"),
    netCents: sum("netCents"),
    creatorCents,
    davimaxCents,
    payoutFeeCents,
    withholdingCents,
    fxFeeCents,
    payoutCents,
    payoutLocal: Math.round(payoutCents * rate),
    davimaxKeepsCents: davimaxCents - (creatorPays ? 0 : payoutFeeCents),
    meetsMinimum,
    usageShare,
    creatorPer1000Cents: mine > 0 ? Math.round((subscription.creatorCents / mine) * 1000) : 0,
  };
}
