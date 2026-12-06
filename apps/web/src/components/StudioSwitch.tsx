import Link from "next/link";
import { musicLink, productHome } from "@/lib/links";

/** Film | Music switch at the top of the shared Creator Studio. */
export function StudioSwitch({ current }: { current: "film" | "music" }) {
  const tvStudio = productHome("tv").replace(/\/$/, "") + "/studio";
  const item = (id: "film" | "music", label: string, href: string, icon: string) => {
    const on = current === id;
    const cls = `flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
      on ? "bg-[#e3d3c1] text-[#221b17]" : "text-mist hover:text-white"
    }`;
    const body = (
      <>
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={icon} /></svg>
        {label}
      </>
    );
    // Same-product link stays client-side; the other studio may live on the other domain.
    return on ? (
      <Link href={id === "film" ? "/studio" : "/music/studio"} aria-current="page" className={cls}>{body}</Link>
    ) : (
      <a href={href} className={cls}>{body}</a>
    );
  };
  return (
    <div className="flex flex-wrap items-center gap-3">
      <p className="label">Creator Studio</p>
      <div role="group" aria-label="Studio" className="flex rounded-full bg-black/30 p-1 ring-1 ring-white/15">
        {item("film", "Films & series", tvStudio, "M3 6h18v12H3zM8 21h8")}
        {item("music", "Music & scores", musicLink("/studio"), "M9 18V5l11-2v13M9 18a3 3 0 1 1-3-3 3 3 0 0 1 3 3zm11-2a3 3 0 1 1-3-3 3 3 0 0 1 3 3z")}
      </div>
    </div>
  );
}
