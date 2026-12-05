import { bilingualMetadata } from "@/lib/share-metadata";
import type { Metadata } from "next";
import MarketplaceClient from "@/components/marketplace/MarketplaceClient";
export const metadata: Metadata = bilingualMetadata("en", "/marketplace", {
  title: "The Souk",
  description: "Browse Saudi family-run stalls for dates, honey, coffee, fragrances and handcrafted pieces.",
});
export default function Page() { return <MarketplaceClient english />; }
