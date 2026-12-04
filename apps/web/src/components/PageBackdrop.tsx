"use client";

import { usePathname } from "next/navigation";

type Motif = "room" | "arc" | "lines" | "layers" | "bubbles";

/**
 * Page backgrounds made from the user's design references, always in the Davimax palette:
 * - room:    the sand room of photo 1 (Music) / warm light (TV)
 * - arc:     rings with round buttons on them (arc-menu reference)
 * - lines:   a tick scale whose line bulges and glows (slider reference)
 * - layers:  soft stacked layers like dunes (stacked-cards reference)
 * - bubbles: clear liquid-glass lenses (button recording)
 * Each page picks one, and it fades in when you change page.
 */
const MUSIC: [string, Motif][] = [
  ["/music/artist", "arc"],
  ["/music/album", "layers"],
  ["/music/playlist", "layers"],
  ["/music/search", "lines"],
  ["/music/library", "lines"],
  ["/music/premium", "bubbles"],
];
const TV: [string, Motif][] = [
  ["/title", "arc"],
  ["/watch", "arc"],
  ["/browse", "lines"],
  ["/search", "lines"],
  ["/legal", "lines"],
  ["/plans", "bubbles"],
  ["/studio", "layers"],
  ["/account", "layers"],
  ["/login", "layers"],
  ["/admin", "layers"],
  ["/design", "bubbles"],
];

export function motifFor(product: "music" | "tv", path: string): Motif {
  const list = product === "music" ? MUSIC : TV;
  // On music.davimax.com the browser shows "/x" for "/music/x".
  const p = product === "music" && !path.startsWith("/music") ? `/music${path === "/" ? "" : path}` : path;
  return list.find(([prefix]) => p === prefix || p.startsWith(`${prefix}/`))?.[1] ?? "room";
}

export function PageBackdrop({ product }: { product: "music" | "tv" }) {
  const motif = motifFor(product, usePathname());
  return (
    <>
      <div className={product === "music" ? "music-backdrop" : "tv-backdrop"} aria-hidden />
      {motif !== "room" && (
        <div key={motif} className="motif-backdrop" aria-hidden>
          <MotifArt motif={motif} />
        </div>
      )}
    </>
  );
}

function MotifArt({ motif }: { motif: Exclude<Motif, "room"> }) {
  const common = { className: "h-full w-full", viewBox: "0 0 1440 900", preserveAspectRatio: "xMidYMid slice" } as const;
  if (motif === "arc") {
    const cx = 160, cy = 470;
    const dots = [-50, -25, 0, 25, 50].map((deg) => {
      const a = (deg * Math.PI) / 180;
      return { x: cx + 560 * Math.cos(a), y: cy + 560 * Math.sin(a) };
    });
    return (
      <svg {...common}>
        <circle cx={cx} cy={cy} r="420" fill="var(--motif-fill)" />
        {[440, 560, 720, 900].map((r, i) => (
          <circle key={r} cx={cx} cy={cy} r={r} fill="none" stroke="var(--motif-line)" strokeWidth={i === 1 ? 1.6 : 1} opacity={1 - i * 0.2} />
        ))}
        {dots.map((d, i) => (
          <circle key={i} cx={d.x} cy={d.y} r="30" fill="var(--motif-fill)" stroke="var(--motif-line)" strokeWidth="1.2" />
        ))}
      </svg>
    );
  }
  if (motif === "lines") {
    const x = 1180, y = 430;
    const d = `M ${x} 0 L ${x} ${y - 140} C ${x} ${y - 60}, ${x - 60} ${y - 55}, ${x - 60} ${y} C ${x - 60} ${y + 55}, ${x} ${y + 60}, ${x} ${y + 140} L ${x} 900`;
    return (
      <svg {...common}>
        <defs>
          <radialGradient id="motif-glow">
            <stop offset="0%" stopColor="var(--motif-glow)" stopOpacity="0.55" />
            <stop offset="100%" stopColor="var(--motif-glow)" stopOpacity="0" />
          </radialGradient>
        </defs>
        <ellipse cx={x - 70} cy={y} rx="220" ry="300" fill="url(#motif-glow)" />
        {Array.from({ length: 31 }, (_, i) => (
          <line key={i} x1={x - 110} x2={x - (i % 5 === 0 ? 70 : 85)} y1={i * 30} y2={i * 30} stroke="var(--motif-line)" strokeWidth="1.2" opacity={i % 5 === 0 ? 0.9 : 0.5} />
        ))}
        <path d={d} fill="none" stroke="var(--motif-line)" strokeWidth="2" />
        <circle cx={x + 10} cy={y} r="44" fill="var(--motif-fill)" stroke="var(--motif-line)" strokeWidth="1.4" />
      </svg>
    );
  }
  if (motif === "layers") {
    const waves = [
      "M0 560 C 260 470 520 640 780 560 S 1260 470 1440 540 V900 H0Z",
      "M0 650 C 300 560 560 720 860 640 S 1280 580 1440 640 V900 H0Z",
      "M0 740 C 320 670 620 800 920 730 S 1300 690 1440 740 V900 H0Z",
    ];
    return (
      <svg {...common}>
        {waves.map((w, i) => (
          <path key={i} d={w} fill="var(--motif-fill)" stroke="var(--motif-line)" strokeWidth="1" opacity={0.6 + i * 0.2} />
        ))}
        {[[1180, 180], [1290, 250], [240, 220]].map(([cx, cy], i) => (
          <path key={i} d={`M${cx} ${cy - 14} L${cx + 4} ${cy - 4} L${cx + 14} ${cy} L${cx + 4} ${cy + 4} L${cx} ${cy + 14} L${cx - 4} ${cy + 4} L${cx - 14} ${cy} L${cx - 4} ${cy - 4}Z`} fill="var(--motif-line)" opacity="0.7" />
        ))}
      </svg>
    );
  }
  // bubbles
  const lenses = [
    { x: 1120, y: 220, w: 220, h: 220 },
    { x: 1240, y: 560, w: 260, h: 120 },
    { x: 140, y: 640, w: 160, h: 160 },
    { x: 260, y: 160, w: 90, h: 90 },
  ];
  return (
    <svg {...common}>
      <defs>
        <linearGradient id="motif-lens" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.28" />
          <stop offset="55%" stopColor="#ffffff" stopOpacity="0.03" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.12" />
        </linearGradient>
      </defs>
      {lenses.map((l, i) => (
        <g key={i}>
          <rect x={l.x - l.w / 2} y={l.y - l.h / 2} width={l.w} height={l.h} rx={l.h / 2} fill="var(--motif-fill)" />
          <rect x={l.x - l.w / 2} y={l.y - l.h / 2} width={l.w} height={l.h} rx={l.h / 2} fill="url(#motif-lens)" stroke="var(--motif-rim)" strokeWidth="1.5" />
        </g>
      ))}
    </svg>
  );
}
