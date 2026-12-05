"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import { ArrowUpRight, MoreHorizontal } from "lucide-react";
import { api } from "@/lib/api-client";
import { homeImages } from "@/components/home/homeImages";
import s from "@/app/en/english.module.css";
import { displayCategory } from "@/lib/i18n/catalog-en";
import { EnglishWalkwayStall, type EnglishStore } from "./EnglishMarketCards";
import StoreLane from "@/components/home/StoreLane";
import Skeleton from "@/components/ui/Skeleton";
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
export default function EnglishCatalog() {
 const [categories,setCategories]=useState<Category[]|null>(null);
 const [stores,setStores]=useState<EnglishStore[]|null>(null);
 const [categoryError,setCategoryError]=useState(false);
 const [storeError,setStoreError]=useState(false);
 useEffect(()=>{
 let active=true;
 api.get<{categories:Category[]}>("/api/categories").then(d=>{if(active)setCategories(d.categories);}).catch(()=>{if(active)setCategoryError(true);});
 api.get<{stores:EnglishStore[]}>("/api/stores?limit=5&locale=en").then(d=>{if(active)setStores(d.stores);}).catch(()=>{if(active)setStoreError(true);});
 return()=>{active=false;};
 },[]);
 return <div className={s.wrap}>
 <section id="souk" className={s.section} aria-labelledby="en-souk-heading" aria-busy={!storeError && stores===null}>
 <header className={`${s.heading} ${homeLayout.walkwayHeading}`} data-munira-clear="">
   <h2 id="en-souk-heading">Meet the stalls in our souk</h2>
   <p>Each stall is run by a Saudi family or artisan. Step inside to see what the seller makes.</p>
   <a className={walkway.all} href="/en/marketplace?view=stores#stores">All stalls</a>
 </header>
 {storeError ? <p role="alert" className={walkway.notice}>Stalls could not be loaded.</p> : stores?.length===0 ? <p className={walkway.notice}>No featured stalls are available yet.</p> : (
   <>
   {stores===null && <p role="status" className={s.note}>Loading local stalls…</p>}
   <StoreLane locale="en">
     {stores===null ? Array.from({length:4},(_,index)=>(
       <div key={index} className={walkway.skeleton} aria-hidden="true">
         <Skeleton height={28} radius="20px 20px 0 0" />
         <Skeleton height={150} radius="0" />
         <div className={walkway.skeletonBody}><Skeleton height={18} width="60%" /><Skeleton height={14} /></div>
       </div>
     )) : <>
       {stores.map(store=><EnglishWalkwayStall key={store.id} store={store}/>)}
       <div className={walkway.endCard}>
         <h3 className={walkway.endTitle}>There’s more around the corner</h3>
         <p className={walkway.endText}>Find more Saudi makers. Delivery depends on each stall and your address.</p>
         <a className={walkway.endCta} href="/en/marketplace?view=stores#stores">Browse all stalls</a>
       </div>
     </>}
   </StoreLane>
   </>
 )}
 </section>
 <section id="categories" className={s.section} aria-labelledby="en-categories-heading">
   <div className={s.heading}>
     <h2 id="en-categories-heading">Find something to bring home</h2>
     <p>Start with a flavour, a fragrance or a craft that catches your eye.</p>
   </div>
   {categoryError && <p role="alert">Categories could not be loaded.</p>}
   {categories === null && !categoryError ? <p role="status">Loading categories…</p> : (
     <div className={s.grid}>
       {categories?.map((category) => {
         const photo = category.image?.startsWith("/images/categories/") ? category.image : homeImages.categories[category.slug];
         return (
           <a key={category.id} href={"/en/marketplace?category=" + encodeURIComponent(category.slug)} className={`${s.card} ${s.category}`}>
             <div className={s.categoryMedia}>{photo && <Image src={photo} alt="" fill sizes="(max-width:767px) 50vw, 25vw" />}</div>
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
   )}
 </section>

 </div>;
}
