import Image from "next/image";
import { ArrowUpRight, MoreHorizontal } from "lucide-react";
import categoryStyles from "@/components/home/categories.module.css";
import { homeImages } from "@/components/home/homeImages";
import s from "@/app/en/english.module.css";
import { displayCategory } from "@/lib/i18n/catalog-en";
import { EnglishWalkwayStall, type EnglishStore } from "./EnglishMarketCards";
import StoreLane from "@/components/home/StoreLane";
import walkway from "@/components/home/stalls.module.css";
import homeLayout from "@/app/en/english-home-layout.module.css";
type Category={id:string;slug:string;nameAr:string;nameEn?:string|null;image:string|null};
const categoryNotes: Record<string,string> = {
 dates:"Discover a Saudi pantry favourite.", honey:"Explore local honey from Saudi sellers.",
 "oud-perfumes":"Find fragrances inspired by Saudi traditions.",
 "abayas-accessories":"Discover abayas and pieces for everyday wear.",
 "home-decor":"Find a small piece of the souk for your home.",
 "natural-products":"Browse natural goods by local makers.",
 kitchen:"Explore flavours and finds for the kitchen.",
};
export default function EnglishCatalog({ categories, stores }: { categories: Category[] | null; stores: EnglishStore[] | null }) {
 return <div className={s.wrap}>
 <section id="souk" className={s.section} aria-labelledby="en-souk-heading">
 <header className={`${s.heading} ${homeLayout.walkwayHeading}`} data-munira-clear="">
   <h2 id="en-souk-heading">Meet the stalls in our souk</h2>
   <p>Each stall is run by a Saudi family or artisan. Step inside to see what the seller makes.</p>
   <a className={walkway.all} href="/en/marketplace?view=stores#stores">All stalls</a>
 </header>
 {stores === null ? <p role="status" className={walkway.notice}>Stalls could not be loaded.</p> : stores.length === 0 ? <p className={walkway.notice}>No featured stalls are available yet.</p> : (
   <StoreLane locale="en">
       {stores.map(store=><EnglishWalkwayStall key={store.id} store={store}/>)}
       <div className={walkway.endCard}>
         <h3 className={walkway.endTitle}>There’s more around the corner</h3>
         <p className={walkway.endText}>Find more Saudi makers. Delivery depends on each stall and your address.</p>
         <a className={walkway.endCta} href="/en/marketplace?view=stores#stores">Browse all stalls</a>
       </div>
   </StoreLane>
 )}
 </section>
 <section id="categories" className={s.section} aria-labelledby="en-categories-heading">
   <div className={s.heading}>
     <h2 id="en-categories-heading">Find something to bring home</h2>
     <p>Start with a flavour, a fragrance or a craft that catches your eye.</p>
   </div>
   {categories === null && <p role="status">Categories could not be loaded. You can still browse the souk.</p>}
     <div className={s.grid}>
       {categories?.map((category) => {
         const photo = category.image?.startsWith("/images/categories/") ? category.image : homeImages.categories[category.slug];
         return (
           <a key={category.id} href={"/en/marketplace?category=" + encodeURIComponent(category.slug)} className={`${s.card} ${s.category}`}>
             <div className={s.categoryMedia}>{photo && <Image src={photo} alt="" fill sizes="(max-width:767px) 50vw, 25vw" className={categoryStyles.photoTone} data-category-photo={category.slug} />}</div>
             <span className={s.categoryDetails}>
               <strong>{displayCategory(category)}</strong>
               {categoryNotes[category.slug] && <span>{categoryNotes[category.slug]}</span>}
             </span>
             <ArrowUpRight className={s.categoryArrow} size={17} aria-hidden="true" />
           </a>
         );
       })}
       <a href="/en/marketplace" className={`${s.card} ${s.category}`}>
         <div className={`${s.categoryMedia} ${homeLayout.moreCategoryMedia}`}>
           <MoreHorizontal size={36} strokeWidth={1.4} aria-hidden="true" />
         </div>
         <span className={s.categoryDetails}>
           <strong>More</strong>
           <span>Browse all products in the souk.</span>
         </span>
         <ArrowUpRight className={s.categoryArrow} size={17} aria-hidden="true" />
       </a>
     </div>
 </section>

 </div>;
}
