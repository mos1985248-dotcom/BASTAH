// app/page.tsx
import type { Metadata } from "next";
import HomeClient from "@/components/home/HomeClient";
import { bilingualMetadata } from "@/lib/share-metadata";

export const metadata: Metadata = bilingualMetadata("ar", "/", {
  title: "بسطة مارت | سوق الأسر المنتجة السعودية",
  description: "اكتشف منتجات الأسر المنتجة والحرفيين السعوديين، من التمور والقهوة إلى القطع اليدوية، في سوق مستوحى من البسطات الشعبية.",
});

export default function HomePage() {
  return <HomeClient />;
}
