import { productEnabled } from "@/lib/env";
import { productHome } from "@/lib/links";

/** Pill that switches between Davimax Music and Davimax TV (hidden when only one is live). */
export function ProductSwitch({ current }: { current?: "music" | "tv" }) {
  if (!productEnabled.music || !productEnabled.tv) return null;
  const item = (p: "music" | "tv", label: string) => (
    <a
      href={productHome(p)}
      aria-current={current === p ? "page" : undefined}
      className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
        current === p ? "bg-white/15 text-white" : "text-mist hover:text-white"
      }`}
    >
      {label}
    </a>
  );
  return (
    <div className="flex rounded-full bg-white/5 p-1 ring-1 ring-white/10">
      {item("music", "Music")}
      {item("tv", "TV")}
    </div>
  );
}
