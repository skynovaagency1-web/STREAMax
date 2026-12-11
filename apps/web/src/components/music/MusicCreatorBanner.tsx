import Link from "next/link";
import { CREATOR_SHARE } from "@davimax/core";
import { productHome } from "@/lib/links";

/** Music twin of the TV creator banner. */
export function MusicCreatorBanner() {
  const tvStudio = productHome("tv").replace(/\/$/, "") + "/studio";
  return (
    <section className="glass relative overflow-hidden rounded-[28px] p-8 sm:p-10">
      <div className="relative grid items-center gap-6 md:grid-cols-[1fr_auto]">
        <div>
          <p className="font-mono text-[10px] tracking-[0.25em] uppercase opacity-75">For artists and composers</p>
          <h2 className="font-display mt-2 text-2xl font-semibold sm:text-3xl">
            Release your music. Keep {Math.round(CREATOR_SHARE * 100)}% of what it earns.
          </h2>
          <p className="mt-2 max-w-2xl text-sm opacity-85">
            Upload singles, albums, or original scores for Davimaxx filmmakers. Paid out monthly.
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row md:flex-col">
          <Link href="/music/studio" className="liquid liquid-press rounded-full px-6 py-3 text-center text-sm font-semibold">
            Open Creator Studio
          </Link>
          <a href={tvStudio} className="rounded-full px-6 py-3 text-center text-sm ring-1 ring-white/25 hover:bg-white/10">
            I make films
          </a>
        </div>
      </div>
    </section>
  );
}
