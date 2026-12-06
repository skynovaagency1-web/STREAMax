import Link from "next/link";
import { CREATOR_SHARE } from "@davimax/core";
import { musicLink } from "@/lib/links";

export function CreatorBanner() {
  return (
    <section className="mx-auto max-w-[1400px] px-4 sm:px-8">
      <div className="relative overflow-hidden rounded-card border border-white/10 bg-ink-800 p-8 sm:p-10">
        <div className="btn brand-gradient absolute -top-24 -right-24 h-72 w-72 rounded-full opacity-30 blur-3xl" />
        <div className="relative grid items-center gap-6 md:grid-cols-[1fr_auto]">
          <div>
            <p className="label">For filmmakers and composers</p>
            <h2 className="font-display mt-2 text-2xl font-bold sm:text-3xl">
              Upload your film or soundtrack. Keep {Math.round(CREATOR_SHARE * 100)}% of what it earns.
            </h2>
            <p className="mt-2 max-w-2xl text-mist">
              Filmmakers and composers share subscription and ad revenue based on watch and listen time. Paid out monthly.
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row md:flex-col">
            <Link href="/studio" className="rounded-2xl bg-white px-6 py-3 text-center font-semibold text-on-accent hover:bg-white/90">
              Upload a film
            </Link>
            <a href={musicLink("/studio")} className="rounded-2xl border border-white/20 px-6 py-3 text-center font-semibold hover:bg-white/10">
              Upload a soundtrack
            </a>
            <Link href="/creators" className="text-center text-sm text-mist hover:text-white">New here? Apply to join →</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
