"use client";

import { useMemo, useState } from "react";
import {
  CALC_SOURCE_LABEL,
  DEFAULT_CALC_INPUT,
  calculatePayout,
  type CalcSource,
  type PayoutCalcInput,
} from "@davimax/core/payoutCalculator";
import { COUNTRIES, ROUTE_INFO, countryInfo } from "@davimax/core/countries";

export interface CalcCreator {
  id: string;
  name: string;
  kind: "artist" | "filmmaker";
  usage: number;
  country: string;
}

type Kind = CalcCreator["kind"];
type NumKey = { [K in keyof PayoutCalcInput]: PayoutCalcInput[K] extends number ? K : never }[keyof PayoutCalcInput];

/** Starting numbers for a typical month, per kind. Every field can be changed. */
const PRESET: Record<Kind, Partial<PayoutCalcInput>> = {
  filmmaker: {
    ...DEFAULT_CALC_INPUT,
  },
  artist: {
    ...DEFAULT_CALC_INPUT,
    subscriptionRevenueEur: 20_000,
    totalUsage: 3_000_000,
    creatorUsage: 48_200,
    adImpressions: 15_000,
    cpmEur: 4,
    rentals: 0,
    purchases: 22,
    purchasePriceEur: 1.29,
    tips: 31,
    tipAverageEur: 4,
  },
};

const eur = (c: number) => (c / 100).toLocaleString("fr-FR", { style: "currency", currency: "EUR" });
const num = (n: number) => n.toLocaleString("fr-FR");

const SOURCE_TONE: Record<CalcSource, string> = {
  subscription: "#cdb69e",
  ads: "#9a8875",
  rental: "#e3d3bf",
  purchase: "#b39f88",
  tip: "#f2e6d8",
};

/** Admin payout calculator: type in a month's numbers, see what the creator is paid and why. */
export function PayoutCalculator({ creators }: { creators: CalcCreator[] }) {
  const [kind, setKind] = useState<Kind>("filmmaker");
  const [who, setWho] = useState("");
  const [country, setCountry] = useState("FR");
  const [input, setInput] = useState<PayoutCalcInput>({ ...DEFAULT_CALC_INPUT, ...PRESET.filmmaker });
  const r = useMemo(() => calculatePayout(input), [input]);

  const set = (k: NumKey, v: string) => setInput((s) => ({ ...s, [k]: v === "" ? 0 : Number(v.replace(",", ".")) }));
  const pickKind = (k: Kind) => {
    setKind(k);
    setWho("");
    setInput((s) => ({ ...DEFAULT_CALC_INPUT, ...PRESET[k], currency: s.currency, eurRate: s.eurRate, fxFeePercent: s.fxFeePercent, payoutFeeFixedEur: s.payoutFeeFixedEur, payoutFeePercent: s.payoutFeePercent }));
  };
  const pickCountry = (code: string) => {
    const c = countryInfo(code);
    setCountry(c.code === "XX" ? "FR" : c.code);
    setInput((s) => ({
      ...s,
      currency: c.currency,
      eurRate: c.eurRate,
      fxFeePercent: c.currency === "EUR" ? 0 : 1,
      payoutFeeFixedEur: c.route === "manual" ? 5 : DEFAULT_CALC_INPUT.payoutFeeFixedEur,
      payoutFeePercent: c.route === "manual" ? 0 : DEFAULT_CALC_INPUT.payoutFeePercent,
    }));
  };
  const pickCreator = (id: string) => {
    setWho(id);
    const c = creators.find((x) => x.id === id);
    if (!c) return;
    pickCountry(countryInfo(c.country).code);
    if (c.kind !== kind) {
      setKind(c.kind);
      const ci = countryInfo(c.country);
      setInput({ ...DEFAULT_CALC_INPUT, ...PRESET[c.kind], creatorUsage: c.usage, currency: ci.currency, eurRate: ci.eurRate, fxFeePercent: ci.currency === "EUR" ? 0 : 1,
        payoutFeeFixedEur: ci.route === "manual" ? 5 : DEFAULT_CALC_INPUT.payoutFeeFixedEur, payoutFeePercent: ci.route === "manual" ? 0 : DEFAULT_CALC_INPUT.payoutFeePercent });
    } else setInput((s) => ({ ...s, creatorUsage: c.usage }));
  };

  const place = countryInfo(country);
  const foreign = input.currency !== "EUR";
  const local = (minor: number) => (minor / 100).toLocaleString("fr-FR", { style: "currency", currency: input.currency, maximumFractionDigits: input.currency === "XOF" || input.currency === "XAF" || input.currency === "JPY" ? 0 : 2 });
  const unit = kind === "artist" ? "plays" : "minutes watched";
  const name = creators.find((c) => c.id === who)?.name ?? (kind === "artist" ? "This artist" : "This filmmaker");
  const shown = r.lines.filter((l) => l.paidCents > 0 || l.source === "subscription");

  const field = (k: NumKey, label: string, opts: { suffix?: string; step?: string; hint?: string } = {}) => (
    <label className="block">
      <span className="text-xs text-mist">{label}</span>
      <span className="mt-1 flex items-center rounded-2xl border border-white/15 bg-white/5 focus-within:border-white/40">
        <input
          type="number"
          inputMode="decimal"
          min={0}
          step={opts.step ?? "any"}
          value={Number.isFinite(input[k]) ? input[k] : 0}
          onChange={(e) => set(k, e.target.value)}
          className="w-full min-w-0 bg-transparent px-3 py-2 text-sm tabular-nums focus:outline-none"
        />
        {opts.suffix && <span className="pr-3 font-mono text-[11px] text-mist">{opts.suffix}</span>}
      </span>
      {opts.hint && <span className="mt-1 block text-[11px] text-mist/80">{opts.hint}</span>}
    </label>
  );

  const group = (title: string, hint: string, children: React.ReactNode) => (
    <fieldset className="glass rounded-card p-5">
      <legend className="sr-only">{title}</legend>
      <p className="font-display text-lg font-semibold">{title}</p>
      <p className="mb-3 text-xs text-mist">{hint}</p>
      <div className="grid gap-3 sm:grid-cols-2">{children}</div>
    </fieldset>
  );

  const total = Math.max(1, r.paidCents);
  const bar = [
    { label: who ? `${name.split(" ")[0]} gets` : "Creator gets", cents: r.creatorCents, color: "var(--grad)" },
    { label: "Davimaxx keeps", cents: r.davimaxCents, color: "#6c5d50" },
    { label: "VAT", cents: r.vatCents, color: "rgba(255,255,255,.18)" },
    { label: "Card fees", cents: r.feeCents, color: "rgba(255,255,255,.08)" },
  ];

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[1.15fr_1fr]">
      <div className="space-y-5">
        <div className="glass flex flex-wrap items-center gap-3 rounded-card p-4">
          <div className="flex rounded-full bg-white/5 p-1" role="tablist" aria-label="Creator type">
            {(["filmmaker", "artist"] as Kind[]).map((k) => (
              <button key={k} role="tab" aria-selected={kind === k} onClick={() => pickKind(k)}
                className={`rounded-full px-4 py-1.5 text-sm transition ${kind === k ? "bg-white/12 text-white ring-1 ring-white/15" : "text-mist hover:text-white"}`}>
                {k === "artist" ? "♪ Music artist" : "▶ Filmmaker"}
              </button>
            ))}
          </div>
          <label className="ml-auto flex items-center gap-2 text-sm text-mist">
            Fill in from
            <select value={who} onChange={(e) => pickCreator(e.target.value)}
              className="rounded-full border border-white/15 bg-[#1b1512] px-3 py-1.5 text-sm text-white focus:border-white/40 focus:outline-none">
              <option value="">Example numbers</option>
              {creators.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.kind === "artist" ? "artist" : "filmmaker"})</option>)}
            </select>
          </label>
        </div>

        {group("Subscriber share", `Part of subscription money goes into a pot, shared by ${unit}.`, <>
          {field("subscriptionRevenueEur", "All subscriptions this month", { suffix: "€", hint: "What subscribers paid, VAT included" })}
          {field("poolPercent", "Pot for creator titles", { suffix: "%", hint: "Share of subscription money set aside" })}
          {field("totalUsage", `All ${unit} in the pot`, { suffix: kind === "artist" ? "plays" : "min" })}
          {field("creatorUsage", `${name}'s ${unit}`, { suffix: kind === "artist" ? "plays" : "min" })}
        </>)}

        {group("Ads", "Free viewers see ads on their titles. Advertisers pay per 1 000 ads shown.", <>
          {field("adImpressions", "Ads shown on their titles", { step: "1" })}
          {field("cpmEur", "Paid per 1 000 ads", { suffix: "€", hint: "Usually 2 to 15 € in France" })}
        </>)}

        {group("Sales and tips", "Direct payments from viewers and fans, VAT included.", <>
          {kind === "filmmaker" && <>
            {field("rentals", "Rentals (48h)", { step: "1" })}
            {field("rentalPriceEur", "Rental price", { suffix: "€" })}
          </>}
          {field("purchases", kind === "artist" ? "Tracks / albums bought" : "Films bought", { step: "1" })}
          {field("purchasePriceEur", "Average price", { suffix: "€" })}
          {field("tips", "Tips received", { step: "1" })}
          {field("tipAverageEur", "Average tip", { suffix: "€" })}
        </>)}

        {group("Where they live", "Sets the currency and how the money gets to them.", <>
          <label className="block sm:col-span-2">
            <span className="text-xs text-mist">Country</span>
            <select value={country} onChange={(e) => pickCountry(e.target.value)}
              className="mt-1 w-full rounded-2xl border border-white/15 bg-[#1b1512] px-3 py-2 text-sm focus:border-white/40 focus:outline-none">
              {[...COUNTRIES].sort((a, b) => a.name.localeCompare(b.name)).map((c) => <option key={c.code} value={c.code}>{c.name} · {c.currency}</option>)}
            </select>
            <span className="mt-1 block text-[11px] text-mist/80"><span className="text-white">{ROUTE_INFO[place.route].label}.</span> {ROUTE_INFO[place.route].help}</span>
          </label>
          {foreign && field("eurRate", `1 € in ${input.currency}`, { hint: "Example rate: check today's rate" })}
          {foreign && field("fxFeePercent", "Currency conversion cost", { suffix: "%" })}
          {field("withholdingPercent", "Tax held back in France", { suffix: "%", hint: place.zone === "france" ? "French residents: 0%" : "Up to 25% on royalties paid abroad, often 0-15% with a tax treaty. Ask the accountant." })}
        </>)}

        <details className="glass rounded-card p-5">
          <summary className="cursor-pointer font-display text-lg font-semibold">Fees and rules</summary>
          <p className="mb-3 text-xs text-mist">Already set to Davimaxx&apos;s standard terms. Change them to test a deal.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {field("creatorSharePercent", "Creator share", { suffix: "%", hint: "Davimaxx standard: 70%" })}
            {field("vatPercent", "VAT in viewer prices", { suffix: "%", hint: "France: 20%" })}
            {field("cardFeePercent", "Card fee", { suffix: "%", hint: "Stripe, European cards" })}
            {field("cardFeeFixedEur", "Card fee per payment", { suffix: "€" })}
            {field("payoutFeePercent", "Payout transfer fee", { suffix: "%" })}
            {field("payoutFeeFixedEur", "Payout fee per transfer", { suffix: "€" })}
            {field("minimumPayoutEur", "Minimum payout", { suffix: "€", hint: "Less than this rolls over to next month" })}
            <label className="block">
              <span className="text-xs text-mist">Payout fee paid by</span>
              <select value={input.payoutFeePaidBy} onChange={(e) => setInput((s) => ({ ...s, payoutFeePaidBy: e.target.value as "davimax" | "creator" }))}
                className="mt-1 w-full rounded-2xl border border-white/15 bg-[#1b1512] px-3 py-2 text-sm focus:border-white/40 focus:outline-none">
                <option value="davimax">Davimaxx</option>
                <option value="creator">The creator</option>
              </select>
            </label>
          </div>
        </details>
      </div>

      <div className="space-y-5 xl:sticky xl:top-4">
        <section className="glass rounded-card p-6" aria-live="polite">
          <p className="label">Paid to {name} this month</p>
          <p className="font-display mt-1 text-5xl font-semibold text-brand tabular-nums sm:text-6xl">{eur(r.payoutCents)}</p>
          {foreign && r.payoutCents > 0 && <p className="font-display text-2xl text-mist tabular-nums">≈ {local(r.payoutLocal)}</p>}
          <p className="mt-2 text-sm text-mist">
            {r.meetsMinimum
              ? `${place.route === "stripe" ? "Sent to their bank by Stripe on the 5th." : "Paid by international transfer on the 5th."} ${input.payoutFeePaidBy === "creator" ? `They pay the ${eur(r.payoutFeeCents)} transfer fee.` : `Davimaxx pays the ${eur(r.payoutFeeCents)} transfer fee.`}${r.withholdingCents ? ` ${eur(r.withholdingCents)} tax held back for the French tax office.` : ""}${r.fxFeeCents ? ` ${eur(r.fxFeeCents)} currency conversion.` : ""}`
              : r.creatorCents > 0
                ? `${eur(r.creatorCents)} earned, under the ${eur(Math.round(input.minimumPayoutEur * 100))} minimum: it rolls over to next month.`
                : "Nothing earned with these numbers."}
          </p>

          <div className="mt-5 flex h-3 overflow-hidden rounded-full bg-white/5" aria-hidden>
            {bar.map((b) => b.cents > 0 && <span key={b.label} style={{ width: `${(b.cents / total) * 100}%`, background: b.color }} />)}
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-4">
            {bar.map((b) => (
              <div key={b.label}>
                <dt className="flex items-center gap-1.5 text-xs text-mist"><span className="h-2 w-2 rounded-full" style={{ background: b.color }} />{b.label}</dt>
                <dd className="font-semibold tabular-nums">{eur(b.cents)}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="glass rounded-card p-6">
          <h2 className="font-display text-xl font-semibold">Where it comes from</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[460px] text-left text-sm">
              <thead className="text-xs text-mist">
                <tr className="border-b border-white/10">
                  <th className="py-2 font-medium">Source</th>
                  <th className="py-2 text-right font-medium">Paid</th>
                  <th className="py-2 text-right font-medium">VAT + fees</th>
                  <th className="py-2 text-right font-medium">Net</th>
                  <th className="py-2 text-right font-medium">Creator {input.creatorSharePercent}%</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((l) => (
                  <tr key={l.source} className="border-b border-white/5">
                    <td className="py-2.5"><span className="mr-2 inline-block h-2 w-2 rounded-full" style={{ background: SOURCE_TONE[l.source] }} />{CALC_SOURCE_LABEL[l.source]}</td>
                    <td className="py-2.5 text-right tabular-nums text-mist">{eur(l.paidCents)}</td>
                    <td className="py-2.5 text-right tabular-nums text-mist">−{eur(l.vatCents + l.feeCents)}</td>
                    <td className="py-2.5 text-right tabular-nums">{eur(l.netCents)}</td>
                    <td className="py-2.5 text-right font-semibold tabular-nums text-amber">{eur(l.creatorCents)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td className="pt-3 font-semibold">Total</td>
                  <td className="pt-3 text-right tabular-nums">{eur(r.paidCents)}</td>
                  <td className="pt-3 text-right tabular-nums text-mist">−{eur(r.vatCents + r.feeCents)}</td>
                  <td className="pt-3 text-right tabular-nums">{eur(r.netCents)}</td>
                  <td className="pt-3 text-right font-semibold tabular-nums text-amber">{eur(r.creatorCents)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
          <ul className="mt-4 space-y-1.5 text-xs text-mist">
            <li>• {name} has {(r.usageShare * 100).toLocaleString("fr-FR", { maximumFractionDigits: 2 })}% of all {unit} in the pot ({num(Math.round(input.creatorUsage))} of {num(Math.round(input.totalUsage))}).</li>
            <li>• That is about {eur(r.creatorPer1000Cents)} for the creator per 1 000 {unit} from subscriptions.</li>
            <li>• VAT goes to the tax office and card fees go to Stripe, so the {input.creatorSharePercent}/{100 - input.creatorSharePercent} split is on what is left.</li>
          </ul>
        </section>
      </div>
    </div>
  );
}
