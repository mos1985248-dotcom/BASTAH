import { bilingualMetadata } from "@/lib/share-metadata";
import type { Metadata } from "next";

export const metadata: Metadata = bilingualMetadata("ar", "/register", {
  title: "إنشاء حساب | بسطة مارت",
  description: "انضم إلى بسطة مارت كمشترٍ أو صاحب متجر للأسر المنتجة والحرفيين.",
  noindex: true,
});

export default function PageLayout({ children }: { children: React.ReactNode }) {
  return children;
}
