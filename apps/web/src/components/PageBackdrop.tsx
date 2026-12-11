"use client";

import { usePathname } from "next/navigation";

type Motif = "room" | "arc" | "lines" | "layers" | "bubbles" | "tear" | "curl" | "wave" | "dots";

/**
 * Page backgrounds made from the user's design references, always in the Davimaxx palette:
 * - room:    the sand room of photo 1 (Music) / warm light (TV)
 * - arc:     rings with round buttons on them (arc-menu reference)
 * - lines:   a tick scale whose line bulges and glows (slider reference)
 * - layers:  soft stacked layers like dunes (stacked-cards reference)
 * - bubbles: clear liquid-glass lenses (button recording)
 * - tear:    a second colour behind a torn edge (torn-paper wallpaper)
 * - curl:    a page peeling back with a lit, curled flap (page-curl wallpapers)
 * - wave:    an S-curve split with a raised rim (leather and layered-curve wallpapers)
 * - dots:    a diagonal split with raised round buttons along it (dots wallpaper)
 * Each page picks one, and it fades in when you change page.
 */
const MUSIC: [string, Motif][] = [
  ["/music/artist", "arc"],
  ["/music/album", "curl"],
  ["/music/playlist", "wave"],
  ["/music/search", "lines"],
  ["/music/library", "dots"],
  ["/music/premium", "bubbles"],
];
const TV: [string, Motif][] = [
  ["/title", "arc"],
  ["/watch", "arc"],
  ["/browse", "wave"],
  ["/search", "lines"],
  ["/legal", "lines"],
  ["/plans", "bubbles"],
  ["/studio", "dots"],
  ["/account", "curl"],
  ["/login", "tear"],
  ["/admin", "layers"],
  ["/soon", "tear"],
  ["/design", "bubbles"],
];

export function motifFor(product: "music" | "tv", path: string): Motif {
  const list = product === "music" ? MUSIC : TV;
  // On music.davimaxx.com the browser shows "/x" for "/music/x".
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
  if (motif === "tear") {
    // Jagged edge from a fixed seed, so it is identical on every render.
    let seed = 7;
    const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    const pts: string[] = [];
    for (let y = -20; y <= 920; y += 18) {
      const base = 960 + 120 * Math.sin(y / 140) + 60 * Math.sin(y / 53);
      pts.push(`${(base + (rnd() - 0.5) * 70).toFixed(0)},${y}`);
    }
    const edge = pts.join(" L ");
    return (
      <svg {...common}>
        <defs>
          <linearGradient id="tear-panel" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--panel-a)" />
            <stop offset="100%" stopColor="var(--panel-b)" />
          </linearGradient>
          <filter id="tear-shadow" x="-10%" y="-10%" width="120%" height="120%">
            <feDropShadow dx="-10" dy="6" stdDeviation="10" floodColor="#000" floodOpacity="0.35" />
          </filter>
        </defs>
        <path d={`M ${edge} L 1460 920 L 1460 -20 Z`} fill="url(#tear-panel)" />
        <path d={`M ${edge}`} fill="none" stroke="var(--panel-edge)" strokeWidth="10" strokeLinejoin="bevel" opacity="0.55" filter="url(#tear-shadow)" />
        <path d={`M ${edge}`} fill="none" stroke="var(--panel-lip)" strokeWidth="3" strokeLinejoin="bevel" />
      </svg>
    );
  }
  if (motif === "curl") {
    return (
      <svg {...common}>
        <defs>
          <linearGradient id="curl-panel" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--panel-a)" />
            <stop offset="100%" stopColor="var(--panel-b)" />
          </linearGradient>
          <linearGradient id="curl-flap" x1="0" y1="0" x2="1" y2="0.4">
            <stop offset="0%" stopColor="var(--panel-b)" />
            <stop offset="45%" stopColor="var(--panel-lip)" />
            <stop offset="100%" stopColor="var(--panel-a)" />
          </linearGradient>
          <filter id="curl-shadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="-14" dy="18" stdDeviation="18" floodColor="#000" floodOpacity="0.35" />
          </filter>
        </defs>
        <path d="M 1440 260 C 1300 300 1180 420 1120 560 C 1060 700 980 820 860 900 L 1440 900 Z" fill="url(#curl-panel)" />
        <path
          d="M 1440 260 C 1330 330 1270 300 1250 420 C 1235 520 1250 600 1180 660 C 1260 640 1340 600 1440 470 Z"
          fill="url(#curl-flap)"
          filter="url(#curl-shadow)"
        />
        <path d="M 1440 260 C 1330 330 1270 300 1250 420 C 1235 520 1250 600 1180 660" fill="none" stroke="var(--panel-lip)" strokeWidth="1.5" opacity="0.8" />
      </svg>
    );
  }
  if (motif === "wave") {
    const edge = "M 1040 -20 C 1000 140 1180 200 1120 330 C 1060 460 1180 520 1110 640 C 1050 750 1150 820 1100 920";
    return (
      <svg {...common}>
        <defs>
          <linearGradient id="wave-panel" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--panel-a)" />
            <stop offset="100%" stopColor="var(--panel-b)" />
          </linearGradient>
          <filter id="wave-shadow" x="-20%" y="-10%" width="140%" height="120%">
            <feDropShadow dx="-12" dy="8" stdDeviation="12" floodColor="#000" floodOpacity="0.4" />
          </filter>
        </defs>
        <path d={`${edge} L 1460 920 L 1460 -20 Z`} fill="url(#wave-panel)" />
        <path d={`${edge} L 1460 920 L 1460 -20 Z`} transform="translate(46 0)" fill="var(--panel-a)" opacity="0.55" />
        <path d={edge} fill="none" stroke="var(--panel-edge)" strokeWidth="16" strokeLinecap="round" filter="url(#wave-shadow)" />
        <path d={edge} fill="none" stroke="var(--panel-lip)" strokeWidth="2" transform="translate(-5 0)" opacity="0.8" />
      </svg>
    );
  }
  if (motif === "dots") {
    // On the right edge so the raised dots stay clear of page text.
    const balls = [
      { x: 1330, y: 170 },
      { x: 1300, y: 340 },
      { x: 1340, y: 510 },
      { x: 1330, y: 770, ring: true },
    ];
    return (
      <svg {...common}>
        <defs>
          <linearGradient id="dots-panel" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--panel-a)" />
            <stop offset="100%" stopColor="var(--panel-b)" />
          </linearGradient>
          <radialGradient id="dots-ball" cx="0.35" cy="0.3" r="0.8">
            <stop offset="0%" stopColor="var(--ball-hi)" />
            <stop offset="100%" stopColor="var(--ball-lo)" />
          </radialGradient>
          <filter id="dots-shadow" x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="10" dy="14" stdDeviation="12" floodColor="#000" floodOpacity="0.4" />
          </filter>
        </defs>
        <path d="M 1460 -20 L 1080 -20 L 1400 920 L 1460 920 Z" fill="url(#dots-panel)" />
        <path d="M 1080 -20 L 1400 920" stroke="#000" strokeOpacity="0.25" strokeWidth="10" filter="url(#dots-shadow)" />
        {balls.map((d, i) => (
          <g key={i}>
            {d.ring && <circle cx={d.x} cy={d.y} r="62" fill="none" stroke="var(--panel-b)" strokeWidth="9" />}
            <circle cx={d.x} cy={d.y} r="52" fill="url(#dots-ball)" filter="url(#dots-shadow)" />
          </g>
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
