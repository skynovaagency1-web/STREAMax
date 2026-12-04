import { notFound } from "next/navigation";
import { PRODUCTS, type Product } from "@davimax/core";
import { Logo } from "@/components/Logo";

/** Shown on a product's domain while that product is switched off. */
export default async function SoonPage({ params }: { params: Promise<{ product: string }> }) {
  const product = (await params).product as Product;
  const info = PRODUCTS[product];
  if (!info) notFound();
  return (
    <div className="grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <div className="flex justify-center"><Logo product={product === "music" ? "Music" : "TV"} /></div>
        <h1 className="font-display mt-8 text-4xl font-extrabold sm:text-5xl">{info.name} is coming soon</h1>
        <p className="mx-auto mt-3 max-w-md text-mist">{info.tagline}</p>
      </div>
    </div>
  );
}
