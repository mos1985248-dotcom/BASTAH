// app/page.tsx
import type { Metadata } from "next";
import HomeClient from "@/components/home/HomeClient";

export const metadata: Metadata = {
  title: "بسطة مارت | منصة الأسر المنتجة السعودية",
  description: "منصة بسطة مارت تجمع أفضل المنتجات من الأسر السعودية المنتجة — تسوّق منتجات سعودية أصيلة بدون عمولة على مبيعات التجار",
  openGraph: {
    siteName: "بسطة مارت",
    title: "بسطة مارت | منصة الأسر المنتجة السعودية",
    description: "ادعم الأسر المنتجة واكتشف منتجات سعودية أصيلة على بسطة مارت",
    locale: "ar_SA",
    type: "website",
  },
};

export default function HomePage() {
  return <HomeClient />;
}
