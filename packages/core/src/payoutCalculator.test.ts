import { describe, expect, it } from "vitest";
import { DEFAULT_CALC_INPUT, calculatePayout, vatIncluded } from "./payoutCalculator";

const zero = {
  ...DEFAULT_CALC_INPUT,
  subscriptionRevenueEur: 0, adImpressions: 0, rentals: 0, purchases: 0, tips: 0,
  vatPercent: 0, cardFeePercent: 0, cardFeeFixedEur: 0, payoutFeePercent: 0, payoutFeeFixedEur: 0, minimumPayoutEur: 0,
};

describe("payout calculator", () => {
  it("takes VAT out of a VAT-included price", () => {
    expect(vatIncluded(12_000, 20)).toBe(2_000);
    expect(vatIncluded(399, 0)).toBe(0);
  });

  it("splits a plain sale 70/30", () => {
    const r = calculatePayout({ ...zero, purchases: 1, purchasePriceEur: 10 });
    expect(r.creatorCents).toBe(700);
    expect(r.davimaxCents).toBe(300);
    expect(r.payoutCents).toBe(700);
  });

  it("removes VAT and card fees before the split", () => {
    const r = calculatePayout({ ...zero, rentals: 1, rentalPriceEur: 12, vatPercent: 20, cardFeePercent: 1.5, cardFeeFixedEur: 0.25 });
    const l = r.lines.find((x) => x.source === "rental")!;
    expect(l.vatCents).toBe(200);
    expect(l.feeCents).toBe(43); // 1.5% of 12 € + 0.25 €
    expect(l.netCents).toBe(957);
    expect(l.creatorCents + l.davimaxCents).toBe(957);
  });

  it("gives the creator their slice of the subscriber pool", () => {
    const r = calculatePayout({ ...zero, subscriptionRevenueEur: 10_000, poolPercent: 50, totalUsage: 1000, creatorUsage: 100 });
    expect(r.usageShare).toBeCloseTo(0.1);
    expect(r.lines[0].paidCents).toBe(50_000);
    expect(r.creatorCents).toBe(35_000);
  });

  it("pays ads without VAT", () => {
    const r = calculatePayout({ ...zero, vatPercent: 20, adImpressions: 10_000, cpmEur: 5 });
    expect(r.lines.find((l) => l.source === "ads")).toMatchObject({ paidCents: 5000, vatCents: 0, creatorCents: 3500 });
  });

  it("holds the money when under the minimum", () => {
    const r = calculatePayout({ ...zero, minimumPayoutEur: 20, tips: 1, tipAverageEur: 5 });
    expect(r.creatorCents).toBe(350);
    expect(r.meetsMinimum).toBe(false);
    expect(r.payoutCents).toBe(0);
  });

  it("charges the payout fee to whoever pays it", () => {
    const base = { ...zero, purchases: 10, purchasePriceEur: 10, payoutFeePercent: 0.25, payoutFeeFixedEur: 0.1 };
    const d = calculatePayout(base);
    expect(d.payoutCents).toBe(7000);
    expect(d.davimaxKeepsCents).toBe(3000 - 28);
    const c = calculatePayout({ ...base, payoutFeePaidBy: "creator" });
    expect(c.payoutCents).toBe(7000 - 28);
  });

  it("holds back tax and converts currency for creators abroad", () => {
    const r = calculatePayout({ ...zero, purchases: 10, purchasePriceEur: 10, withholdingPercent: 10, currency: "NGN", eurRate: 1700, fxFeePercent: 1 });
    expect(r.withholdingCents).toBe(700);
    expect(r.fxFeeCents).toBe(63);
    expect(r.payoutCents).toBe(7000 - 700 - 63);
    expect(r.payoutLocal).toBe((7000 - 700 - 63) * 1700);
  });

  it("charges no conversion for euro payouts", () => {
    const r = calculatePayout({ ...zero, purchases: 1, purchasePriceEur: 10, fxFeePercent: 2 });
    expect(r.fxFeeCents).toBe(0);
    expect(r.payoutLocal).toBe(r.payoutCents);
  });

  it("always adds up and never goes negative on bad input", () => {
    const r = calculatePayout({ ...DEFAULT_CALC_INPUT, rentals: -3, cpmEur: Number.NaN, creatorUsage: 9e12 });
    expect(r.paidCents).toBe(r.vatCents + r.feeCents + r.creatorCents + r.davimaxCents);
    for (const l of r.lines) expect(l.netCents).toBeGreaterThanOrEqual(0);
  });
});
