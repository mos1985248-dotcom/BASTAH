import CategoryNav from "@/components/home/CategoryNav";
import type { MarketCategory } from "@/components/categories/useMarketCategories";
import s from "@/app/en/english.module.css";
import { EnglishWalkwayStall, type EnglishStore } from "./EnglishMarketCards";
import StoreLane from "@/components/home/StoreLane";
import walkway from "@/components/home/stalls.module.css";
import homeLayout from "@/app/en/english-home-layout.module.css";
export default function EnglishCatalog({ categories, stores }: { categories: MarketCategory[] | null; stores: EnglishStore[] | null }) {
 return <div className={s.wrap}>
 <section data-section-reveal="" id="souk" className={s.section} aria-labelledby="en-souk-heading">
 <header className={`${s.heading} ${homeLayout.walkwayHeading}`} data-munira-clear="">
   <h2 id="en-souk-heading">The stalls in our souk</h2>
   <p>Each stall is run by a Saudi family or artisan.</p>
   <a className={walkway.all} href="/en/marketplace?view=stores#stores">All stalls</a>
 </header>
 {stores === null ? <p role="status" className={walkway.notice}>Stalls could not be loaded.</p> : stores.length === 0 ? <p className={walkway.notice}>No featured stalls are available yet.</p> : (
   <StoreLane locale="en">
       {stores.map(store=><EnglishWalkwayStall key={store.id} store={store}/>)}
       <div className={walkway.endCard}>
         <h3 className={walkway.endTitle}>Stalls from Saudi family businesses</h3>
         <p className={walkway.endText}>Delivery depends on each stall and your address.</p>
         <a className={walkway.endCta} href="/en/marketplace?view=stores#stores">All stalls</a>
       </div>
   </StoreLane>
 )}
 </section>
 <CategoryNav categories={categories} locale="en" />

 </div>;
}
