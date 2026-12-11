import Link from "next/link";
import { Logo } from "@/components/Logo";
import { ProductSwitch } from "@/components/ProductSwitch";
import { PageBackdrop } from "@/components/PageBackdrop";

/** Account pages are shared by Davimaxx Music and Davimaxx TV. */
export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <div data-theme="tv">
      <PageBackdrop product="tv" />
      <header className="px-4 pt-4 sm:px-8">
        <div className="glass mx-auto flex max-w-[1400px] items-center gap-4 rounded-2xl px-4 py-3">
          <Link href="/" aria-label="Davimaxx home"><Logo /></Link>
          <div className="ml-auto"><ProductSwitch /></div>
        </div>
      </header>
      <main className="pb-16">{children}</main>
    </div>
  );
}
