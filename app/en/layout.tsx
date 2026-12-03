import type { Metadata } from "next";
import Image from "next/image";
import { DM_Sans, Fraunces } from "next/font/google";
import { uiVars } from "@/components/ui/vars";
import LanguageSwitch from "@/components/i18n/LanguageSwitch";
import EnglishBottomNav from "@/components/i18n/EnglishBottomNav";
import PublicMunira from "@/components/munira/PublicMunira";
import EnglishDocument from "@/components/i18n/EnglishDocument";
import { SOCIAL_LINKS } from "@/lib/social-links";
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
const links = [
  { title:"Discover Bastah Mart", items:[["/en/about","About us"],["/en/story","Our story"],["/en/pricing","Seller plans"],["/en/blog","Blog"],["/register","Open a stall (Arabic)"]] },
  { title:"Explore", items:[["/en/marketplace?view=stores","Heritage Souk"],["/en#categories","Shop by category"],["/en/offers","Offers"],["/en/login","Sign in"]] },
  { title:"Help", items:[["/en/faq","Frequently asked questions"],["/dashboard/support","Support (Arabic)"],["/en/reset-password","Reset password"]] },
  { title:"Legal", items:[["/en/terms","Terms and conditions"],["/en/privacy","Privacy policy"],["/en/shipping-policy","Shipping and delivery"],["/en/returns-policy","Returns and cancellations"],["/en/payment-policy","Payment policy"]] },
];
export default function EnglishLayout({children}:{children:React.ReactNode}) {
  return <div lang="en" dir="ltr" data-english-site className={`${s.shell} ${heritage.variable} ${cozy.variable}`} style={uiVars}>
    <EnglishDocument />
    <header className={s.header}>
      <div className={s.top}><span>Safe delivery within available service areas in Saudi Arabia</span><LanguageSwitch english /></div>
      <div className={s.nav}><a href="/en" className={s.brand}><Image src="/images/logo-icon.png" alt="" width={38} height={38}/> <strong>Bastah Mart</strong></a>
      <nav aria-label="Main navigation"><a href="/en">Home</a><a href="/en/marketplace?view=stores">The Souk</a><a href="/en#categories">Categories</a><a href="/en/marketplace">Products</a><a href="/en/story">Our story</a><a href="/en/offers">Offers</a><a href="/en/faq">Help</a></nav>
      <div className={s.navActions}><a href="/en/cart">Cart</a><a href="/en/favorites">Favourites</a><a href="/en/account">My account</a></div></div>
    </header>
    <main className={s.main} id="english-main">{children}</main>
    <footer className={s.footer}>
      <div className={s.footerInner}><div className={s.footerBrand}><Image src="/images/logo-icon.png" alt="" width={44} height={44}/><h2>Bastah Mart</h2><p>A Saudi marketplace bringing family businesses, artisans and their authentic creations together in the spirit of a traditional souk.</p><LanguageSwitch english /></div>
      {links.map(group=><nav key={group.title} aria-label={group.title}><h2>{group.title}</h2>{group.items.map(([href,label])=><a href={href} key={href}>{label}</a>)}</nav>)}</div>
      <div className={s.footerBottom}><span>Bastah Mart © 2026. All rights reserved.</span><div>{Object.entries(SOCIAL_LINKS).filter(([,url])=>Boolean(url)).map(([name,url])=><a key={name} href={String(url)} target="_blank" rel="noopener noreferrer">{name}</a>)}</div></div>
    </footer>
    <EnglishBottomNav/>
    <PublicMunira locale="en" />
  </div>;
}
