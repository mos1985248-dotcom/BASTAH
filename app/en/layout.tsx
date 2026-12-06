import type { Metadata } from "next";
import { DM_Sans, Fraunces } from "next/font/google";
import { uiVars } from "@/components/ui/vars";
import EnglishPageFrame from "@/components/i18n/EnglishPageFrame";
import SiteDocument from "@/components/layout/SiteDocument";
import { HAS_PUBLIC_SITE_ORIGIN, SITE_URL } from "@/src/config/site";
import s from "./english.module.css";

// Load the Latin variable faces on English routes only.
const heritage = Fraunces({
  subsets: ["latin"],
  display: "swap",
  style: ["normal", "italic"],
  axes: ["opsz", "SOFT", "WONK"],
  variable: "--font-serif-heritage",
});

const cozy = DM_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-sans-cozy",
});

export const metadata: Metadata = {
  metadataBase: HAS_PUBLIC_SITE_ORIGIN ? new URL(SITE_URL) : undefined,
  title: { default:"Bastah Mart | Authentic Saudi Creations", template:"%s | Bastah Mart" },
  description:"Discover Saudi artisan products and local family businesses in a heritage-inspired marketplace.",
  openGraph:{locale:"en_US",alternateLocale:"ar_SA",siteName:"Bastah Mart",type:"website"},
  // Keep the existing English indexing policy until SEO launch is approved.
  robots:{index:false,follow:false},
};
export default function EnglishLayout({children}:{children:React.ReactNode}) {
  return <SiteDocument locale="en"><div lang="en" dir="ltr" data-english-site className={`${s.shell} ${heritage.variable} ${cozy.variable}`} style={uiVars}>
    <EnglishPageFrame>{children}</EnglishPageFrame>
  </div></SiteDocument>;
}
