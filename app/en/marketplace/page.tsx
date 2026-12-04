import type { Metadata } from "next";
import MarketplaceClient from "@/components/marketplace/MarketplaceClient";
export const metadata: Metadata = {
  title: "The Heritage Souk",
  alternates: { canonical: "/en/marketplace", languages: { ar: "/marketplace", en: "/en/marketplace" } },
};
export default function Page() { return <MarketplaceClient english />; }
