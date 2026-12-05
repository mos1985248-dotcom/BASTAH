// app/page.tsx
import type { Metadata } from "next";
import HomeClient from "@/components/home/HomeClient";
import { publicShareMetadata } from "@/lib/seo/public-share";

export const metadata: Metadata = publicShareMetadata({
  locale: "ar", path: "/",
  title: "بسطة مارت | منصة الأسر المنتجة السعودية",
  description: "اكتشف منتجات الأسر المنتجة والحرفيين السعوديين وتسوق أصالة الصنعة السعودية على بسطة مارت.",
});

export default function HomePage() {
  return <HomeClient />;
}
