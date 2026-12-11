"use client";

import type { PlayableTrack } from "@/lib/music";
import { useMusic } from "./MusicProvider";
import { Cover } from "./Cover";

interface Props {
  artistId: string;
  name: string;
  verified?: boolean;
  genres: string[];
  image?: string;
  from: string;
  to: string;
  trackCount: number;
  albumCount: number;
  tracks: PlayableTrack[];
  bio?: string;
  credit?: string;
}

/**
 * Artist hero after the user's arc-menu reference: a large round portrait cut by the
 * left edge, a thin ring around it, and round glass buttons placed along that ring.
 * Layout only; colours are the Davimaxx theme. Desktop only (mobile keeps the simple hero).
 */
export function ArcHero(p: Props) {
  const m = useMusic();
  const isThis = m.current && p.tracks.some((t) => t.id === m.current!.id);
  const following = m.isFollowing(p.artistId);
  const playable = p.tracks.some((t) => t.src);

  const H = 560;
  const R = 230; // portrait radius
  const ring = R + 62;
  const cx = 150;
  const cy = H / 2;

  const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  const items: { label: string; icon: string; onClick: () => void; disabled?: boolean; pressed?: boolean }[] = [
    {
      label: isThis && m.playing ? "Pause" : "Play",
      icon: isThis && m.playing ? "M7 5h3.5v14H7zm6.5 0H17v14h-3.5z" : "M8.5 5.5v13l10-6.5z",
      onClick: () => (isThis ? m.toggle() : m.playList(p.tracks)),
      disabled: !playable,
    },
    {
      label: following ? "Following" : "Follow",
      icon: following ? "M5 12.5l4.5 4.5L19 7.5" : "M12 5v14M5 12h14",
      onClick: () => m.follow(p.artistId, !following),
      pressed: following,
    },
    { label: `Popular · ${p.trackCount}`, icon: "M4 18h3v-6H4zm6.5 0h3V6h-3zM17 18h3v-9h-3z", onClick: () => scrollTo("popular") },
    { label: `Albums · ${p.albumCount}`, icon: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 6.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5Z", onClick: () => scrollTo("albums") },
    { label: "Support", icon: "M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z", onClick: () => scrollTo("support") },
  ];
  // Spread the buttons over -56°..+56° on the ring.
  const spread = 112;
  const at = (i: number) => {
    const a = ((-spread / 2 + (spread / (items.length - 1)) * i) * Math.PI) / 180;
    return { x: cx + ring * Math.cos(a), y: cy + ring * Math.sin(a) };
  };

  return (
    <section className="relative hidden overflow-hidden rounded-card md:block" style={{ height: H }}>
      {/* Blurred photo backdrop */}
      <Cover from={p.from} to={p.to} image={p.image} className="absolute inset-0 scale-110 blur-2xl" />
      <div className="absolute inset-0 bg-[rgb(34_27_23/0.45)]" aria-hidden />

      {/* Ring */}
      <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
        <circle cx={cx} cy={cy} r={ring} fill="none" stroke="rgb(244 235 225 / 0.45)" strokeWidth="1.5" />
        <circle cx={cx} cy={cy} r={R + 10} fill="none" stroke="rgb(244 235 225 / 0.25)" strokeWidth="1" />
      </svg>

      {/* Portrait disc with the name inside */}
      <div className="absolute overflow-hidden rounded-full shadow-[0_40px_80px_-30px_rgb(0_0_0/0.8)]" style={{ left: cx - R, top: cy - R, width: R * 2, height: R * 2 }}>
        <Cover from={p.from} to={p.to} image={p.image} className="h-full w-full" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/10 via-black/35 to-black/60" aria-hidden />
        <div className="absolute top-1/2 -translate-y-1/2 text-[#f4ebe1]" style={{ left: R - 40, width: R }}>
          {p.verified && <p className="font-mono text-[11px] tracking-[0.14em] uppercase opacity-90">Verified artist</p>}
          <h1 className="font-display mt-1 text-5xl leading-[0.95] font-semibold">{p.name}</h1>
          <div className="my-3 h-px w-40 bg-[#f4ebe1]/50" aria-hidden />
          <p className="text-sm opacity-90">{p.genres.join(" · ")}</p>
        </div>
      </div>

      {/* About, on the right */}
      {p.bio && (
        <div className="glass absolute top-1/2 right-8 w-[min(22rem,30%)] -translate-y-1/2 rounded-card p-6 text-sm lg:right-12">
          <p className="label">About</p>
          <p className="mt-2 leading-relaxed text-mist">{p.bio}</p>
          {p.credit && <p className="mt-3 text-xs text-mist">{p.credit}</p>}
        </div>
      )}

      {/* Buttons on the arc */}
      {items.map((it, i) => {
        const { x, y } = at(i);
        return (
          <button
            key={it.label}
            onClick={it.onClick}
            disabled={it.disabled}
            aria-pressed={it.pressed}
            className="group absolute flex items-center gap-4 text-[#f4ebe1] disabled:opacity-40"
            style={{ left: x - 32, top: y - 32 }}
          >
            <span className="liquid liquid-press grid h-16 w-16 place-items-center rounded-full bg-[rgb(52_40_32/0.55)]">
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d={it.icon} />
              </svg>
            </span>
            <span className="font-mono text-xs tracking-[0.14em] uppercase opacity-90 group-hover:opacity-100">{it.label}</span>
          </button>
        );
      })}
    </section>
  );
}
