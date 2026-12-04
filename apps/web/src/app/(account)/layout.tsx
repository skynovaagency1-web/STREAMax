import Link from "next/link";
import { Logo } from "@/components/Logo";
import { ProductSwitch } from "@/components/ProductSwitch";

/** Account pages are shared by Davimax Music and Davimax TV. */
export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="px-4 pt-4 sm:px-8">
        <div className="glass mx-auto flex max-w-[1400px] items-center gap-4 rounded-2xl px-4 py-3">
          <Link href="/" aria-label="Davimax home"><Logo /></Link>
          <div className="ml-auto"><ProductSwitch /></div>
        </div>
      </header>
      <main className="pb-16">{children}</main>
    </>
  );
}
