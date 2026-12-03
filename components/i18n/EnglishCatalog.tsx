"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { api } from "@/lib/api-client";
import { homeImages } from "@/components/home/homeImages";
import s from "@/app/en/english.module.css";
import { displayCategory } from "@/lib/i18n/catalog-en";
import { EnglishStoreCard } from "./EnglishMarketCards";
import MobileHeritageGate from "@/components/marketplace/MobileHeritageGate";
import DesktopHeritageGate from "@/components/marketplace/DesktopHeritageGate";
type Category={id:string;slug:string;nameAr:string;nameEn?:string|null;image:string|null};
type Store={id:string;slug:string;nameAr:string;nameEn?:string|null;city:string;coverImage:string|null;logo?:string|null;isVerified:boolean;avgRating:number;totalReviews:number};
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
 const [stores,setStores]=useState<Store[]|null>(null);
 const [categoryError,setCategoryError]=useState(false);
 const [storeError,setStoreError]=useState(false);
 useEffect(()=>{
 let active=true;
 api.get<{categories:Category[]}>("/api/categories").then(d=>{if(active)setCategories(d.categories);}).catch(()=>{if(active)setCategoryError(true);});
 api.get<{stores:Store[]}>("/api/stores?limit=4").then(d=>{if(active)setStores(d.stores);}).catch(()=>{if(active)setStoreError(true);});
 return()=>{active=false;};
 },[]);
 return <div className={s.wrap}>
 <section id="souk" className={s.section}><div className={s.heading}><div className={s.ornament}/><h2>Meet the shops in our souk</h2><p>Each stall leads to a Saudi shop. Browse by city or step inside to see what the seller makes.</p></div><div className={s.souk}><div className={s.gateReuse} dir="rtl"><MobileHeritageGate welcome="Welcome to our Souk"/><DesktopHeritageGate welcome="Welcome to our Souk"/></div>
 {storeError?<p role="alert">Shops could not be loaded.</p>:stores===null?<p role="status">Loading local shops…</p>:stores.length===0?<p>No featured shops are available yet.</p>:<div className={s.soukGrid}>{stores.map(store=><EnglishStoreCard key={store.id} store={store}/>)}</div>}
 <p className={s.note}>Delivery depends on each shop and your address.</p><a className={s.cta} href="/en/marketplace?view=stores">Browse all shops</a></div></section>
 <section id="categories" className={s.section}><div className={s.heading}><div className={s.ornament}/><h2>Find something to bring home</h2><p>Start with a flavour, a fragrance or a craft that catches your eye.</p></div>
 {categoryError?<p role="alert">Categories could not be loaded.</p>:categories===null?<p role="status">Loading categories…</p>:<div className={s.grid}>{categories.map(c=>{const photo=c.image?.startsWith("/images/categories/")?c.image:homeImages.categories[c.slug];return <a key={c.id} href={"/en/marketplace?category="+encodeURIComponent(c.slug)} className={s.card+" "+s.category}><div className={s.categoryMedia}>{photo&&<Image src={photo} alt="" fill sizes="(max-width:767px) 50vw, 25vw"/>}</div><span className={s.categoryDetails}><strong>{displayCategory(c)}</strong>{categoryNotes[c.slug]&&<span>{categoryNotes[c.slug]}</span>}</span><ArrowUpRight className={s.categoryArrow} size={17} aria-hidden="true" /></a>})}</div>}
 </section>

 </div>;
}
