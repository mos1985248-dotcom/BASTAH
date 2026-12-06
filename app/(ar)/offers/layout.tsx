import { bilingualMetadata } from "@/lib/share-metadata";
import type { Metadata } from "next";

export const metadata: Metadata = bilingualMetadata("ar", "/offers", {
  title: "العروض والكوبونات | بسطة مارت",
  description: "اكتشف العروض والكوبونات المتاحة من متاجر بسطة مارت.",
});

export default function PageLayout({ children }: { children: React.ReactNode }) {
  return children;
}
