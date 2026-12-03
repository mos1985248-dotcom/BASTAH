import type { Metadata } from "next";
import EnglishSellerProducts from "@/components/i18n/EnglishSellerProducts";

export const metadata: Metadata = { title: "Products" };
export default function Page() {
  return <EnglishSellerProducts />;
}
