// app/page.tsx
import type { Metadata } from "next";
import HomeClient from "@/components/home/HomeClient";
import { SITE_URL, HOME_SHARE_IMAGE, absoluteShareImage } from "@/src/config/site";

export const metadata: Metadata = {
  title: "بسطة مارت | منصة الأسر المنتجة السعودية",
  description: "منصة بسطة مارت تجمع أفضل المنتجات من الأسر السعودية المنتجة — تسوّق منتجات سعودية أصيلة بدون عمولة على مبيعات التجار",
  alternates: { canonical: SITE_URL + "/" },
  twitter: { card: "summary_large_image", images: [absoluteShareImage(HOME_SHARE_IMAGE)] },
  openGraph: {
    url: SITE_URL + "/",
    images: [{ url: absoluteShareImage(HOME_SHARE_IMAGE), width: 1200, height: 630, alt: "بسطة مارت — سوق الأسر المنتجة" }],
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
