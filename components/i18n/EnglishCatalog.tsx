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
 dates:"A Saudi pantry favourite.", honey:"Local honey from Saudi sellers.",
 "oud-perfumes":"Fragrances inspired by Saudi traditions.",
 "abayas-accessories":"Abayas and pieces for everyday wear.",
 "home-decor":"A small piece of the souk for your home.",
 "natural-products":"Natural goods by local makers.",
 kitchen:"Flavours and finds for the kitchen.",
};
export default function EnglishCatalog({ categories, stores }: { categories: Category[] | null; stores: EnglishStore[] | null }) {
 return <div className={s.wrap}>
 <section id="souk" className={s.section} aria-labelledby="en-souk-heading">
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
 <section id="categories" className={s.section} aria-labelledby="en-categories-heading">
   <div className={s.heading}>
     <h2 id="en-categories-heading">Products by category</h2>
     <p>Saudi flavours, fragrances and crafts.</p>
   </div>
   {categories === null && <p role="status">Categories could not be loaded. You can still browse the souk.</p>}
     <div className={s.grid}>
       {categories?.map((category) => {
         const photo = category.image?.startsWith("/images/categories/") ? category.image : homeImages.categories[category.slug];
         return (
           <a key={category.id} href={"/en/marketplace?category=" + encodeURIComponent(category.slug)} className={`${s.card} ${s.category}`}>
             <div className={s.categoryMedia}>{photo && <Image src={photo} alt="" fill loading="lazy" sizes="(max-width:767px) 50vw, 25vw" className={categoryStyles.photoTone} data-category-photo={category.slug} />}</div>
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
