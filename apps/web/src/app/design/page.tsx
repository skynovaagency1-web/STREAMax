import type { Metadata } from "next";
import { LogoMark, Logo } from "@/components/Logo";
import { LiquidDemo } from "@/components/LiquidDemo";

export const metadata: Metadata = { title: "Design system", robots: { index: false } };

const PALETTE = [
  ["--bg", "#0A0908", "Page background (TV)"],
  ["--surface", "#15120F", "Cards, player, panels"],
  ["--surface-2", "#201B16", "Hover, inputs"],
  ["--text", "#F2E6D8", "Main text (champagne)"],
  ["--text-soft", "#BAB0A7", "Secondary text (stone)"],
  ["--accent", "#C9B6A2", "Buttons, links (sand)"],
  ["--accent-deep", "#8A7765", "Pressed, active (taupe)"],
  ["sand", "#D8CDC1", "Music page (sand room)"],
  ["taupe glass", "#342820", "Music glass, 80%"],
  ["clay", "#534133", "Music accent"],
] as const;

function Panel({ theme, children }: { theme: "tv" | "music"; children: React.ReactNode }) {
  return (
    <section data-theme={theme} className="relative isolate overflow-hidden rounded-card p-6 text-white sm:p-8">
      <div className={theme === "music" ? "music-backdrop !absolute" : "tv-backdrop !absolute !opacity-60"} aria-hidden />
      {theme === "tv" && <div className="absolute inset-0 -z-[2] bg-ink-950" aria-hidden />}
      {children}
    </section>
  );
}

function Samples({ theme }: { theme: "tv" | "music" }) {
  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <Logo product={theme === "music" ? "Music" : "TV"} />
        <nav className="glass flex gap-1 rounded-full p-1.5 text-sm">
          <span className="rounded-full bg-white/15 px-4 py-1.5">For you</span>
          <span className="px-4 py-1.5 text-mist">Search</span>
          <span className="px-4 py-1.5 text-mist">Library</span>
        </nav>
      </div>

      <div>
        <p className="label">Martian Mono · label</p>
        <h3 className="font-display mt-2 text-5xl leading-none font-semibold">Cormorant Garamond</h3>
        <p className="mt-3 max-w-md text-mist">Jost for text. Independent music, films and series. Creators keep 70% of what they earn.</p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button className="btn brand-gradient inline-flex items-center gap-2 rounded-full px-6 py-3 font-semibold">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden><path d="M8 5v14l11-7z" /></svg>
          Play
        </button>
        <button className="btn rounded-xl bg-white px-5 py-3 font-semibold text-on-accent">Rent €3.99</button>
        <button className="btn rounded-xl border border-white/25 px-5 py-3 font-semibold">Buy €9.99</button>
        <button className="liquid liquid-press flex items-center gap-3 rounded-full py-2 pr-5 pl-2 text-sm">
          <span className="liquid grid h-8 w-8 place-items-center rounded-full" aria-hidden>+</span>
          Follow
        </button>
        <input aria-label="Example input" placeholder="Search artists" className="rounded-xl border border-white/15 bg-ink-900 px-4 py-3 text-sm outline-none placeholder:text-mist" />
      </div>

      <LiquidDemo />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="glass rounded-card p-5">
          <p className="label">Glass card</p>
          <p className="font-display mt-2 text-2xl font-semibold">Late Night Piano</p>
          <p className="mt-1 text-sm text-mist">5 songs · 26 min</p>
        </div>
        <div className="rounded-card border border-white/10 bg-ink-900 p-5">
          <p className="label">Solid card</p>
          <p className="font-display mt-2 text-2xl font-semibold">Monthly statement</p>
          <p className="mt-1 font-mono text-sm text-mist">€ 1 254,30 · 70%</p>
        </div>
        <div className="rounded-card p-5" style={{ background: "linear-gradient(135deg,#3C2A21 0%,#8E735B 40%,#CDB69E 75%,#F2E6D8 100%)" }}>
          <p className="font-mono text-[11px] tracking-[0.14em] text-[#F2E6D8] uppercase">Signature gradient</p>
          <p className="font-display mt-2 text-2xl font-semibold text-[#F2E6D8]">Davigoo</p>
        </div>
      </div>

      {/* Player, as on Davimaxx Music */}
      <div className="flex justify-center">
        <div className="flex items-center">
          <div className="glass relative z-10 flex w-[min(26rem,70vw)] flex-col gap-1.5 rounded-full py-3 pr-14 pl-6">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">Nocturne Op. 9 No. 2</p>
                <p className="truncate text-xs text-mist">Frédéric Chopin</p>
              </div>
              <span className="grid h-11 w-11 place-items-center rounded-full ring-1 ring-white/25" aria-hidden>
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor"><path d="M8.5 5.5v13l10-6.5z" /></svg>
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] text-mist">1:12</span>
              <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/20"><div className="brand-gradient h-full w-1/4" /></div>
              <span className="font-mono text-[10px] text-mist">4:36</span>
            </div>
          </div>
          <div className="glass -ml-12 grid h-[92px] w-[92px] place-items-center rounded-full p-1.5">
            <div className="h-full w-full rounded-full" style={{ background: "linear-gradient(135deg,#534133,#C9B6A2)" }} />
          </div>
        </div>
      </div>
    </div>
  );
}

/** Design preview: colours, fonts, buttons, cards and player for both products. */
export default function DesignPage() {
  return (
    <div data-theme="tv" className="mx-auto max-w-[1200px] space-y-10 px-4 py-12 sm:px-8">
      <header>
        <p className="label">Davimaxx design system</p>
        <h1 className="font-display mt-2 text-5xl font-semibold">Sand, stone and glass</h1>
        <p className="mt-3 max-w-2xl text-mist">
          Davigoo colours with the sand tones of the reference photo. Davimaxx TV sits on deep warm black; Davimaxx Music is a light sand room
          with dark taupe glass. Text contrast is at least 4.5:1 everywhere (checked in tests).
        </p>
        <div className="mt-6 flex items-center gap-4">
          <LogoMark product="music" className="h-12 w-12" />
          <LogoMark product="tv" className="h-12 w-12" />
        </div>
      </header>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {PALETTE.map(([token, hex, use]) => (
          <div key={token} className="overflow-hidden rounded-card border border-white/10">
            <div className="h-20" style={{ background: hex }} />
            <div className="p-3">
              <p className="font-mono text-[11px] text-white">{hex}</p>
              <p className="font-mono text-[10px] text-mist">{token}</p>
              <p className="mt-1 text-xs text-mist">{use}</p>
            </div>
          </div>
        ))}
      </section>

      <div>
        <p className="label mb-3">Davimaxx Music</p>
        <Panel theme="music"><Samples theme="music" /></Panel>
      </div>
      <div>
        <p className="label mb-3">Davimaxx TV</p>
        <Panel theme="tv"><Samples theme="tv" /></Panel>
      </div>
    </div>
  );
}
