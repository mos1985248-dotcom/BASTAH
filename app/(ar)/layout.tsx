import type { Metadata } from "next";
import { HAS_PUBLIC_SITE_ORIGIN, SITE_URL } from "@/src/config/site";
import SiteDocument from "@/components/layout/SiteDocument";

export const metadata: Metadata = {
  metadataBase: HAS_PUBLIC_SITE_ORIGIN ? new URL(SITE_URL) : undefined,
  title: "بسطة مارت | سوق الأسر المنتجة السعودية",
  description: "بسطة مارت سوق سعودي يجمع منتجات الأسر المنتجة والحرفيين، بأصالة الصنعة السعودية وروح الأسواق التراثية.",
  applicationName: "بسطة مارت",
  openGraph: {
    siteName: "بسطة مارت",
    title: "بسطة مارت | سوق الأسر المنتجة السعودية",
    description: "بسطة مارت سوق سعودي يجمع منتجات الأسر المنتجة والحرفيين، بأصالة الصنعة السعودية وروح الأسواق التراثية.",
    locale: "ar_SA",
    type: "website",
  },
};

export default function ArabicLayout({ children }: { children: React.ReactNode }) {
  return <SiteDocument locale="ar">{children}</SiteDocument>;
}
