import { bilingualMetadata } from "@/lib/share-metadata";
// app/marketplace/page.tsx
import type { Metadata } from "next";
import MarketplaceClient from "@/components/marketplace/MarketplaceClient";

export const metadata: Metadata = bilingualMetadata("ar", "/marketplace", {
  title: "ممشى البسطات | بسطة مارت",
  description: "اكتشف منتجات وحرفًا يدوية من الأسر السعودية المنتجة على بسطة مارت — تمور، عسل، عطور، أزياء وأكثر",
});

export default function MarketplacePage() {
  return <MarketplaceClient />;
}
