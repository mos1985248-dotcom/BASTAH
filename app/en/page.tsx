import type { Metadata } from "next";
import Image from "next/image";
import { SHIPPING_COMMISSION_SAR } from "@/src/config/site";
import HeroVisual from "@/components/home/HeroVisual";
import EnglishCatalog from "@/components/i18n/EnglishCatalog";
import EnglishPlans from "@/components/i18n/EnglishPlans";
import EnglishMerchantTools from "@/components/i18n/EnglishMerchantTools";
import EnglishVisitorGuide from "@/components/i18n/EnglishVisitorGuide";
import s from "./english.module.css";
export const metadata: Metadata = { title:"Shop the Saudi souk",alternates:{canonical:"/en",languages:{ar:"/",en:"/en"}} };
export default function EnglishHome() {
 return <>
  <section aria-labelledby="souk-intro">
    <div className={s.hero}>
      <div className={s.heroCopy}>
        <span className={s.heroKicker}>The Saudi souk, online</span>
        <h1 id="souk-intro">Take a piece of <em>Saudi Arabia home.</em></h1>
        <p>Shop Qassim dates, oud and handmade finds from Saudi family-run shops. Meet the makers behind the things you bring home.</p>
        <div className={s.actions}>
          <a className={s.cta} href="#souk">Browse the souk <span aria-hidden="true">→</span></a>
          <a className={s.storyLink} href="#visiting">Shopping while visiting?</a>
        </div>
      </div>
      <HeroVisual english className={s.heroImage} />
    </div>
    <div className={s.trust}><div className={s.trustItems}>
      <span>Delivery by location</span><span>Prices in Saudi riyals (SAR)</span>
      <span>Support local families</span><a href="/en/returns-policy">Returns and cancellations</a>
    </div></div>
  </section>
  <EnglishCatalog />
  <div className={s.wrap}>
    <EnglishVisitorGuide />
    <section className={s.makerStory} aria-labelledby="makers-story">
      <div className={s.makerImage}>
        <Image src="/images/story/story-more-than-product.jpg.jpg" alt="Hands preparing dates at a traditional market counter" fill sizes="(max-width: 700px) 100vw, (max-width: 1200px) 45vw, 620px" />
      </div>
      <div className={s.makerCopy}>
        <div className={s.ornament} aria-hidden="true" />
        <h2 id="makers-story">Good things have a story.</h2>
        <p>A date, a spice blend, a piece made by hand. In a Saudi souk, you meet the people who make the things you take home. Bastah Mart brings that encounter online.</p>
        <a href="/en/story">Read the Bastah story <span aria-hidden="true">→</span></a>
      </div>
    </section>
    <EnglishMerchantTools />
  <div className={s.section}><div className={s.heading}><h2>Plans for every family business</h2><p>No commission on sales. Fixed monthly subscription; SAR {SHIPPING_COMMISSION_SAR} service fee per shipment via external carriers, excluding shipping costs.</p></div><EnglishPlans/><div className={s.actions} style={{marginTop:18}}><a className={s.cta} href="/en/pricing">View seller plans</a></div></div>
  <div className={s.section}><div className={s.tools}><article className={s.card}><h3>Our story</h3><p>From family market stalls to a digital souk that celebrates Saudi heritage.</p><a href="/en/story">Read our story →</a></article><article className={s.card}><h3>Our blog</h3><p>Stories, tips and news from Saudi family businesses.</p><a href="/en/blog">Read our blog →</a></article><article className={s.card}><h3>Start your Bastah for free</h3><p>Register as a seller and create your own shop on Bastah Mart.</p><a className={s.cta} href="/register">Register as a seller (Arabic)</a></article></div></div>
  </div>
 </>;
}
