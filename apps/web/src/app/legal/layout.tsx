import Link from "next/link";
import { Logo } from "@/components/Logo";
import { LegalNav } from "./LegalNav";
import { PageBackdrop } from "@/components/PageBackdrop";

/** Legal pages, shared by music.davimaxx.com and tv.davimaxx.com. Written in French (Davi Group, France). */
export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div data-theme="tv" lang="fr" className="min-h-dvh">
      <PageBackdrop product="tv" />
      <header className="mx-auto flex max-w-5xl items-center justify-between px-4 py-6 sm:px-8">
        <Link href="/" aria-label="Davimaxx"><Logo /></Link>
      </header>
      <div className="mx-auto grid max-w-5xl gap-10 px-4 pb-24 sm:px-8 md:grid-cols-[200px_1fr]">
        <LegalNav />
        <article className="legal max-w-none">{children}</article>
      </div>
    </div>
  );
}
