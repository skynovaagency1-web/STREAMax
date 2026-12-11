import { Suspense } from "react";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { LegalLinks } from "@/components/LegalLinks";
import { PageBackdrop } from "@/components/PageBackdrop";
import { InfoNav } from "@/components/info/InfoNav";

/** About, contact, FAQ, creators and join pages: shared by Davimaxx Music and Davimaxx TV. */
export default function InfoLayout({ children }: { children: React.ReactNode }) {
  return (
    <div data-theme="tv" className="min-h-dvh">
      <PageBackdrop product="tv" />
      <header className="px-4 pt-4 sm:px-8">
        <div className="glass mx-auto flex max-w-[1200px] flex-wrap items-center gap-4 rounded-2xl px-4 py-3">
          <Link href="/" aria-label="Davimaxx home"><Logo /></Link>
          <Suspense><InfoNav /></Suspense>
        </div>
      </header>
      <main className="mx-auto max-w-[1200px] px-4 pt-10 pb-16 sm:px-8">{children}</main>
      <footer className="mx-auto max-w-[1200px] px-4 pb-10 sm:px-8">
        <div className="border-t border-white/10 pt-2"><LegalLinks /></div>
      </footer>
    </div>
  );
}
