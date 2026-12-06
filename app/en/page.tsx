import { getPageCategories, getPagePlans, getPageStalls } from "@/lib/public-page-data";
import { bilingualMetadata } from "@/lib/share-metadata";
import type { Metadata } from "next";
import Image from "next/image";
import { COVERAGE_TEXT } from "@/src/config/coverage";
import { formatNumber } from "@/lib/format-number";
import { SHIPPING_COMMISSION_SAR } from "@/src/config/site";
import HeroVisual from "@/components/home/HeroVisual";
import EnglishCatalog from "@/components/i18n/EnglishCatalog";
import EnglishPlans from "@/components/i18n/EnglishPlans";
import EnglishMerchantTools from "@/components/i18n/EnglishMerchantTools";
import EnglishVisitorGuide from "@/components/i18n/EnglishVisitorGuide";
import motion from "@/components/home/hero-motion.module.css";
import s from "./english.module.css";
import homeLayout from "./english-home-layout.module.css";
export const metadata: Metadata = bilingualMetadata("en", "/", {
  title: "Shop the Saudi souk",
  description: "Discover dates, coffee, oud and handmade pieces from Saudi families and artisans. Meet the makers behind their stalls.",
});
export default async function EnglishHome() {
 const [categories, stalls, plans] = await Promise.all([getPageCategories(), getPageStalls("en"), getPagePlans()]);
 return <>
  <section aria-labelledby="souk-intro">
    <div className={s.hero}>
      <div className={`${s.heroCopy} ${motion.sequence}`}>
        <span className={s.heroKicker}>The Saudi souk, online</span>
        <h1 id="souk-intro">Take a piece of <em>Saudi Arabia home.</em></h1>
        <p className={s.heroDesktopIntro}>Shop Qassim dates, oud and handmade finds from Saudi family-run stalls. Meet the makers behind the things you bring home.</p>
        <p className={s.heroMobileIntro}>Discover Saudi dates, oud and handmade finds from local families.</p>
        <div className={s.actions}>
          <a className={s.cta} href="#souk">Browse the souk <span aria-hidden="true">→</span></a>
          <a className={s.storyLink} href="#visiting">Shopping while visiting?</a>
          <a className={s.heroMobileSeller} href="/en/register?role=seller">Open a stall for free</a>
        </div>
      </div>
      <HeroVisual english className={s.heroImage} />
    </div>
    <div className={s.trust}><div className={s.trustItems}>
      <span>{COVERAGE_TEXT.en}</span><span>Prices in Saudi riyals (SAR)</span>
      <span>Support local families</span><a href="/en/returns-policy">Returns and cancellations</a>
    </div></div>
  </section>
  <EnglishCatalog categories={categories} stores={stalls} />
  <div className={s.wrap}>
    <EnglishVisitorGuide />
    <section className={s.makerStory} aria-labelledby="makers-story">
      <div className={s.makerImage}>
        <Image src="/images/story/story-more-than-product.jpg" alt="Hands preparing dates at a traditional market counter" fill sizes="(max-width: 700px) 100vw, (max-width: 1200px) 45vw, 620px" />
      </div>
      <div className={s.makerCopy}>
        <h2 id="makers-story">Meet the people behind the stalls.</h2>
        <p>A box of dates from Al Qassim. Oud that brings a place to mind. At the souk, the things you take home come with stories. Get to know the family-run stalls that bring those stories to Bastah Mart.</p>
        <a href="/en/story">Read the Bastah story <span aria-hidden="true">→</span></a>
      </div>
    </section>
    <EnglishMerchantTools />
    <section id="seller-plans" className={`${s.section} ${homeLayout.sellerPlans}`} aria-labelledby="seller-plans-title">
      <header className={s.heading}>
        <h2 id="seller-plans-title">Seller plans</h2>
        <p>Choose a free or paid plan. Bastah takes no sales commission. Shipments through carriers carry a SAR {formatNumber(SHIPPING_COMMISSION_SAR, "en")} shipping service fee, excluding shipping costs.</p>
      </header>
      <EnglishPlans plans={plans} />
      <a className={homeLayout.plansCompare} href="/en/pricing">Compare all plan features <span aria-hidden="true">→</span></a>
    </section>
    <div className={`${s.section} ${s.homeLinks}`}>
      <section className={s.homeLinkCard} aria-labelledby="journal-intro">
        <span className={s.visitorKicker}>The Bastah Journal</span>
        <h2 id="journal-intro">Stories from the souk</h2>
        <p>Get to know Saudi family businesses and the craft that goes into running a small stall.</p>
        <a href="/en/blog">Read the journal <span aria-hidden="true"> →</span></a>
      </section>
      <section className={s.homeLinkCard} aria-labelledby="seller-intro">
        <span className={s.visitorKicker}>For Saudi makers</span>
        <h2 id="seller-intro">Make a place for what you make.</h2>
        <p>Set up your own stall on Bastah Mart for free and share your products with shoppers across the marketplace.</p>
        <a href="/en/register?role=seller">Open a stall <span aria-hidden="true"> →</span></a>
      </section>
    </div>
  </div>
 </>;
}
