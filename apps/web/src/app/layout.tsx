import type { Metadata, Viewport } from "next";
import { Inter, Sora } from "next/font/google";
import "./globals.css";
import { PlanProvider } from "@/components/PlanProvider";
import { authEnabled, billingEnabled } from "@/lib/env";
import { getViewer } from "@/lib/viewer";
import { getEntitlements } from "@/lib/entitlements";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const sora = Sora({ subsets: ["latin"], variable: "--font-sora", weight: ["400", "600", "700", "800"] });

export const metadata: Metadata = {
  title: { default: "Davimax — Music, films & series", template: "%s · Davimax" },
  description: "Davimax Music and Davimax TV: independent music, films and series, on one account.",
};

export const viewport: Viewport = { themeColor: "#07060d" };

/** Shared shell for both products. Each product's layout adds its own header and footer. */
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [viewer, entitlements] = await Promise.all([getViewer(), getEntitlements()]);
  return (
    <html lang="en" className={`${inter.variable} ${sora.variable}`}>
      <body className="font-sans antialiased">
        <PlanProvider live={authEnabled} billing={billingEnabled} initial={entitlements} signedIn={Boolean(viewer)}>
          {children}
        </PlanProvider>
      </body>
    </html>
  );
}
