import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Jost, Martian_Mono } from "next/font/google";
import "./globals.css";
import { PlanProvider } from "@/components/PlanProvider";
import { MusicProvider } from "@/components/music/MusicProvider";
import { LiquidFX } from "@/components/LiquidFX";
import { CookieBanner } from "@/components/CookieBanner";
import { authEnabled, billingEnabled } from "@/lib/env";
import { getViewer } from "@/lib/viewer";
import { getEntitlements } from "@/lib/entitlements";

// Davigoo type: Cormorant Garamond for headings, Jost for text, Martian Mono for labels and numbers.
const cormorant = Cormorant_Garamond({ subsets: ["latin"], variable: "--font-cormorant", weight: ["500", "600", "700"] });
const jost = Jost({ subsets: ["latin"], variable: "--font-jost" });
const martian = Martian_Mono({ subsets: ["latin"], variable: "--font-martian", weight: ["400", "500"] });

export const metadata: Metadata = {
  title: { default: "Davimaxx — Music, films & series", template: "%s · Davimaxx" },
  description: "Davimaxx Music and Davimaxx TV: independent music, films and series, on one account.",
};

export const viewport: Viewport = { themeColor: "#0a0908" };

/** Shared shell for both products. Each product's layout adds its own header and footer. */
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [viewer, entitlements] = await Promise.all([getViewer(), getEntitlements()]);
  return (
    <html lang="en" className={`${cormorant.variable} ${jost.variable} ${martian.variable}`}>
      <body className="font-sans antialiased">
        <PlanProvider live={authEnabled} billing={billingEnabled} initial={entitlements} signedIn={Boolean(viewer)}>
          {/* One music player for the whole site, so a track keeps playing between Davimaxx Music and Davimaxx TV. */}
          <MusicProvider signedIn={Boolean(viewer)}>{children}</MusicProvider>
        </PlanProvider>
        <LiquidFX />
        <CookieBanner />
      </body>
    </html>
  );
}
