import type { Metadata } from "next";
import { TITLES, publicTitle } from "@davimax/core";
import { allowedTitles } from "@/lib/parental";
import { SearchView } from "@/components/SearchView";

export const metadata: Metadata = { title: "Search" };

export default async function SearchPage() {
  return <SearchView titles={(await allowedTitles(TITLES)).map(publicTitle)} />;
}
