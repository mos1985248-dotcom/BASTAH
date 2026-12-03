import type { Metadata } from "next";
import Image from "next/image";
import { SHIPPING_COMMISSION_SAR } from "@/src/config/site";
import HeroVisual from "@/components/home/HeroVisual";
import EnglishCatalog from "@/components/i18n/EnglishCatalog";
import EnglishPlans from "@/components/i18n/EnglishPlans";
import s from "./english.module.css";
export const metadata: Metadata = { title:"Discover authentic Saudi creations",alternates:{canonical:"/en",languages:{ar:"/",en:"/en"}} };
export default function EnglishHome() {
 return <>
  <section aria-labelledby="souk-intro">
    <div className={s.hero}>
      <HeroVisual english className={s.heroImage} />
      <div className={s.heroCopy}>
        <span className={s.heroKicker}>The Bastah Mart souk</span>
        <h1 id="souk-intro">A Saudi souk.<em>One family at a time.</em></h1>
        <p>From Qassim dates to handcrafted pieces, find Saudi goods and meet the families behind them.</p>
        <div className={s.actions}>
          <a className={s.cta} href="#souk">Meet the makers <span aria-hidden="true">→</span></a>
          <a className={s.storyLink} href="/en/story">Our story</a>
        </div>
      </div>
    </div>
    <div className={s.trust}><div className={s.trustItems}>
      <span>Delivery where available</span><span>Secure payment options</span>
      <span>Support local families</span><a href="/en/returns-policy">Returns and cancellations</a>
    </div></div>
  </section>
  <EnglishCatalog />
  <section className={s.wrap}>
    <div className={s.makerStory}>
      <div className={s.makerImage}>
        <Image src="/images/story/story-more-than-product.jpg.jpg" alt="Hands preparing dates at a traditional market counter" fill sizes="(max-width: 700px) 100vw, (max-width: 1200px) 45vw, 620px" />
      </div>
      <div className={s.makerCopy}>
        <div className={s.ornament} aria-hidden="true" />
        <h2>Good things have a story.</h2>
        <p>A date, a spice blend, a piece made by hand. In a Saudi souk, you meet the people who make the things you take home. Bastah Mart brings that encounter online.</p>
        <a href="/en/story">Read the Bastah story <span aria-hidden="true">→</span></a>
      </div>
    </div>
  <div className={s.section}><div className={s.heading}><div className={s.ornament}/><h2>Tools for our local makers</h2><p>Helping family businesses focus on their products and customers.</p></div><div className={s.tools}><article className={s.card}><Image src="/images/munira-avatar.png" alt="Munira" width={58} height={58} style={{borderRadius:"50%"}}/><h3>Munira</h3><p>Our smart shop assistant helps sellers write descriptions, create images and monitor sales, subject to the available plan and features.</p></article><article className={s.card}><h3>Pricing & inventory</h3><p>Compare suggested prices based on costs and margins, and record incoming stock, purchase prices and quantities.</p></article><article className={s.card}><h3>Daftari</h3><p>Simple financial records for tracking sales, expenses and profit.</p></article></div></div>
  <div className={s.section}><div className={s.heading}><h2>Plans for every family business</h2><p>No commission on sales. Fixed monthly subscription; SAR {SHIPPING_COMMISSION_SAR} service fee per shipment via external carriers, excluding shipping costs.</p></div><EnglishPlans/><div className={s.actions} style={{marginTop:18}}><a className={s.cta} href="/en/pricing">View seller plans</a></div></div>
  <div className={s.section}><div className={s.tools}><article className={s.card}><h3>Our story</h3><p>From family market stalls to a digital souk that celebrates Saudi heritage.</p><a href="/en/story">Read our story →</a></article><article className={s.card}><h3>Our blog</h3><p>Stories, tips and news from Saudi family businesses.</p><a href="/en/blog">Read our blog →</a></article><article className={s.card}><h3>Start your Bastah for free</h3><p>Register as a seller and create your own shop on Bastah Mart.</p><a className={s.cta} href="/register">Register as a seller (Arabic)</a></article></div></div>
  </section>
 </>;
}
