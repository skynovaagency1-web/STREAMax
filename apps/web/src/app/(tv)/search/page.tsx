import type { Metadata } from "next";
import { TITLES, publicTitle } from "@davimax/core";
import { SearchView } from "@/components/SearchView";

export const metadata: Metadata = { title: "Search" };

export default function SearchPage() {
  return <SearchView titles={TITLES.map(publicTitle)} />;
}
