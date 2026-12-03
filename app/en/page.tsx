import type { Metadata } from "next";
import Image from "next/image";
import { SHIPPING_COMMISSION_SAR } from "@/src/config/site";
import EnglishCatalog from "@/components/i18n/EnglishCatalog";
import EnglishPlans from "@/components/i18n/EnglishPlans";
import s from "./english.module.css";
export const metadata: Metadata = { title:"Discover authentic Saudi creations",alternates:{canonical:"/en",languages:{ar:"/",en:"/en"}} };
export default function EnglishHome() {
 return <>
  <section aria-labelledby="souk-intro">
    <div className={s.hero}>
      <div className={s.heroImage}>
        <Image src="/images/bastah-heritage-premium-poster.webp" alt="Lanterns lighting a traditional Saudi souk" fill priority sizes="(max-width: 700px) 100vw, 68vw" />
      </div>
      <div className={s.heroCopy}>
        <h1 id="souk-intro">Inside the <em>Saudi souk.</em></h1>
        <p>Shop dates, spices and traditional crafts from Saudi artisans and family-run shops.</p>
        <div className={s.actions}>
          <a className={s.cta} href="#souk">Explore the souk <span aria-hidden="true">→</span></a>
          <a className={s.storyLink} href="/en/story">Our story</a>
        </div>
      </div>
    </div>
    <div className={s.trust}>
      <span>Delivery where available</span><span>Secure payment options</span>
      <span>Support local families</span><a href="/en/returns-policy">Returns and cancellations</a>
    </div>
  </section>
  <EnglishCatalog />
  <section className={s.wrap}><div className={s.section}><div className={s.heading}><div className={s.ornament}/><h2>Why Bastah Mart?</h2><p>Every local shop has a story worth discovering.</p></div><div className={s.tools}><article className={s.card}><h3>Made by local hands</h3><p>Discover products that reflect Saudi traditions, skills and family stories.</p></article><article className={s.card}><h3>Meet the makers</h3><p>Explore the shops, discover their products and learn about the people behind them.</p></article><article className={s.card}><h3>Shop with confidence</h3><p>Check available payment and delivery options before confirming your order.</p><a href="/en/faq">Shopping help →</a></article></div></div>
  <div className={s.section}><div className={s.heading}><div className={s.ornament}/><h2>Tools for our local makers</h2><p>Helping family businesses focus on their products and customers.</p></div><div className={s.tools}><article className={s.card}><Image src="/images/munira-avatar.png" alt="Munira" width={58} height={58} style={{borderRadius:"50%"}}/><h3>Munira</h3><p>Our smart shop assistant helps sellers write descriptions, create images and monitor sales, subject to the available plan and features.</p></article><article className={s.card}><h3>Pricing & inventory</h3><p>Compare suggested prices based on costs and margins, and record incoming stock, purchase prices and quantities.</p></article><article className={s.card}><h3>Daftari</h3><p>Simple financial records for tracking sales, expenses and profit.</p></article></div></div>
  <div className={s.section}><div className={s.heading}><h2>Plans for every family business</h2><p>No commission on sales. Fixed monthly subscription; SAR {SHIPPING_COMMISSION_SAR} service fee per shipment via external carriers, excluding shipping costs.</p></div><EnglishPlans/><div className={s.actions} style={{marginTop:18}}><a className={s.cta} href="/en/pricing">View seller plans</a></div></div>
  <div className={s.section}><div className={s.tools}><article className={s.card}><h3>Our story</h3><p>From family market stalls to a digital souk that celebrates Saudi heritage.</p><a href="/en/story">Read our story →</a></article><article className={s.card}><h3>Our blog</h3><p>Stories, tips and news from Saudi family businesses.</p><a href="/en/blog">Read our blog →</a></article><article className={s.card}><h3>Start your Bastah for free</h3><p>Register as a seller and create your own shop on Bastah Mart.</p><a className={s.cta} href="/register">Register as a seller (Arabic)</a></article></div></div>
  </section>
 </>;
}
