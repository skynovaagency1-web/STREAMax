import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { TvFooter } from "@/components/tv/TvFooter";
import { ProductSwitch } from "@/components/ProductSwitch";
import { PageBackdrop } from "@/components/PageBackdrop";
import { PlayerBar } from "@/components/music/PlayerBar";

export const metadata: Metadata = {
  title: { absolute: "Davimaxx TV — Films & series", template: "%s · Davimaxx TV" },
  description: "Films and series from independent filmmakers. Rent, buy, or watch free with ads.",
};

export default function TvLayout({ children }: { children: React.ReactNode }) {
  return (
    <div data-theme="tv">
      <PageBackdrop product="tv" />
      <Header switcher={<ProductSwitch current="tv" />} />
      <main className="pb-16">{children}</main>
      <TvFooter />
      {/* Mini-player: shows once a soundtrack or Davimaxx Music track is playing. */}
      <PlayerBar docked />
    </div>
  );
}
