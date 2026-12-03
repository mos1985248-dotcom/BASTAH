import type { Metadata } from "next";
import { DM_Sans, Fraunces } from "next/font/google";
import { uiVars } from "@/components/ui/vars";
import EnglishFooter from "@/components/i18n/EnglishFooter";
import EnglishHeader from "@/components/i18n/EnglishHeader";
import EnglishBottomNav from "@/components/i18n/EnglishBottomNav";
import PublicMunira from "@/components/munira/PublicMunira";
import EnglishDocument from "@/components/i18n/EnglishDocument";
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
  title: { default:"Bastah Mart | Authentic Saudi Creations", template:"%s | Bastah Mart" },
  description:"Discover Saudi artisan products and local family businesses in a heritage-inspired marketplace.",
  openGraph:{locale:"en_US",alternateLocale:"ar_SA",siteName:"Bastah Mart",type:"website"},
  // Keep the unfinished English experience out of search until the entire buying journey is localized.
  robots:{index:false,follow:false},
};
export default function EnglishLayout({children}:{children:React.ReactNode}) {
  return <div lang="en" dir="ltr" data-english-site className={`${s.shell} ${heritage.variable} ${cozy.variable}`} style={uiVars}>
    <EnglishDocument />
    <EnglishHeader />
    <main className={s.main} id="english-main">{children}</main>
    <EnglishFooter />
    <EnglishBottomNav/>
    <PublicMunira locale="en" />
  </div>;
}
