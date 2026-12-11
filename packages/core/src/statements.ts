import { splitRevenue } from "./revenue";

/** Every euro earned by a creator's work is one ledger entry, split 70/30 at the moment it is earned. */
export type EarningSource = "rental" | "purchase" | "tip" | "subscription-pool";

export interface EarningEntry {
  creatorId: string;
  source: EarningSource;
  grossCents: number;
  /** ISO date. */
  at: string;
}

export interface StatementLine {
  source: EarningSource;
  count: number;
  grossCents: number;
  creatorCents: number;
  platformCents: number;
}

export interface MonthlyStatement {
  creatorId: string;
  /** "YYYY-MM" */
  month: string;
  lines: StatementLine[];
  grossCents: number;
  /** What Davimaxx pays the creator through Stripe Connect. */
  payoutCents: number;
  platformCents: number;
}

/** Split one sale into creator and platform cents (70/30). Used for Stripe Connect transfers. */
export function saleSplit(grossCents: number) {
  return splitRevenue(grossCents);
}

export function monthOf(iso: string): string {
  return iso.slice(0, 7);
}

/** Build one creator's statement for one month from the earnings ledger. */
export function buildStatement(creatorId: string, month: string, ledger: EarningEntry[]): MonthlyStatement {
  const bySource = new Map<EarningSource, StatementLine>();
  for (const e of ledger) {
    if (e.creatorId !== creatorId || monthOf(e.at) !== month) continue;
    const { creatorCents, platformCents } = splitRevenue(e.grossCents);
    const line = bySource.get(e.source) ?? { source: e.source, count: 0, grossCents: 0, creatorCents: 0, platformCents: 0 };
    line.count += 1;
    line.grossCents += e.grossCents;
    line.creatorCents += creatorCents;
    line.platformCents += platformCents;
    bySource.set(e.source, line);
  }
  const lines = [...bySource.values()];
  const grossCents = lines.reduce((s, l) => s + l.grossCents, 0);
  const payoutCents = lines.reduce((s, l) => s + l.creatorCents, 0);
  return { creatorId, month, lines, grossCents, payoutCents, platformCents: grossCents - payoutCents };
}

/** Tip amounts offered to listeners, in cents. */
export const TIP_AMOUNTS = [200, 500, 1000];

export function isValidTip(cents: number): boolean {
  return Number.isInteger(cents) && cents >= 100 && cents <= 10_000;
}
