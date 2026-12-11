import { productEnabled } from "@/lib/env";
import { productHome } from "@/lib/links";

/**
 * Mode switcher between Davimaxx Music and Davimaxx TV (hidden when only one is live).
 * High-contrast pill, kept apart from the page links: it changes the whole platform.
 */
export function ProductSwitch({ current }: { current?: "music" | "tv" }) {
  if (!productEnabled.music || !productEnabled.tv) return null;
  const item = (p: "music" | "tv", label: string) => (
    <a
      href={productHome(p)}
      aria-current={current === p ? "page" : undefined}
      className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold tracking-wide transition ${
        current === p ? "bg-[#e3d3c1] text-[#221b17] shadow-[0_2px_12px_rgb(205_182_158/0.35)]" : "text-[#e3d3c1]/75 hover:bg-white/10 hover:text-[#f2e6d8]"
      }`}
    >
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d={p === "music" ? "M9 18V5l11-2v13M9 18a3 3 0 1 1-3-3 3 3 0 0 1 3 3zm11-2a3 3 0 1 1-3-3 3 3 0 0 1 3 3z" : "M3 6h18v12H3zM8 21h8"} />
      </svg>
      {label}
    </a>
  );
  return (
    <div role="group" aria-label="Davimaxx Music or Davimaxx TV" className="flex shrink-0 rounded-full bg-black/40 p-1 ring-1 ring-[#cdb69e]/35">
      {item("music", "Music")}
      {item("tv", "TV")}
    </div>
  );
}
