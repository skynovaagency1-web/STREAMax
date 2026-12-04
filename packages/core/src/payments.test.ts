import { describe, expect, it } from "vitest";
import { buildStatement, saleSplit, type EarningEntry } from "./statements";
import { splitRevenue } from "./revenue";
import { MUSIC_PREMIUM } from "./music";
import { formatPrice } from "./plans";
import { TITLES } from "./catalog";

describe("payments: 70/30 holds for every amount", () => {
  it("creator gets exactly 70% rounded down to the cent, and the two parts always add up, from 1 cent to €1,000", () => {
    for (let cents = 1; cents <= 100_000; cents++) {
      const { creatorCents, platformCents } = saleSplit(cents);
      expect(creatorCents + platformCents).toBe(cents);
      // Integer maths, so floating-point error can never cost a creator a cent.
      expect(creatorCents).toBe(Math.floor((cents * 7) / 10));
      expect(creatorCents).toBeGreaterThanOrEqual(0);
      expect(platformCents).toBeGreaterThanOrEqual(0);
    }
  });
  it("matches the revenue module used for subscription pools", () => {
    for (const cents of [99, 399, 599, 999, 1299]) expect(saleSplit(cents)).toEqual(splitRevenue(cents));
  });
});

describe("payments: monthly statements", () => {
  const ledger: EarningEntry[] = [
    { creatorId: "c1", source: "rental", grossCents: 399, at: "2026-12-01T10:00:00Z" },
    { creatorId: "c1", source: "rental", grossCents: 399, at: "2026-12-15T10:00:00Z" },
    { creatorId: "c1", source: "purchase", grossCents: 999, at: "2026-12-20T10:00:00Z" },
    { creatorId: "c1", source: "tip", grossCents: 500, at: "2026-12-31T23:59:59Z" },
    { creatorId: "c1", source: "tip", grossCents: 200, at: "2027-01-01T00:00:00Z" }, // next month
    { creatorId: "c2", source: "tip", grossCents: 1000, at: "2026-12-05T10:00:00Z" }, // other creator
  ];
  const s = buildStatement("c1", "2026-12", ledger);

  it("only counts this creator and this month", () => {
    expect(s.grossCents).toBe(399 + 399 + 999 + 500);
    expect(s.lines.find((l) => l.source === "rental")?.count).toBe(2);
  });
  it("payout equals the sum of each sale's 70%, and nothing is lost", () => {
    const expected = [399, 399, 999, 500].reduce((sum, c) => sum + saleSplit(c).creatorCents, 0);
    expect(s.payoutCents).toBe(expected);
    expect(s.payoutCents + s.platformCents).toBe(s.grossCents);
  });
  it("an empty month pays nothing", () => {
    const empty = buildStatement("c3", "2026-12", ledger);
    expect(empty).toMatchObject({ grossCents: 0, payoutCents: 0, platformCents: 0, lines: [] });
  });
});

describe("payments: prices", () => {
  it("are positive whole cents and shown in euros", () => {
    expect(Number.isInteger(MUSIC_PREMIUM.priceMonthlyCents)).toBe(true);
    for (const t of TITLES.filter((x) => x.ppv)) {
      expect(t.ppv!.rentCents).toBeGreaterThan(0);
      expect(t.ppv!.buyCents).toBeGreaterThan(t.ppv!.rentCents);
    }
    expect(formatPrice(399)).toContain("€");
  });
});
