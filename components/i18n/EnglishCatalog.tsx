"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import { api } from "@/lib/api-client";
import { homeImages } from "@/components/home/homeImages";
import s from "@/app/en/english.module.css";
import MobileHeritageGate from "@/components/marketplace/MobileHeritageGate";
import DesktopHeritageGate from "@/components/marketplace/DesktopHeritageGate";
type Category={id:string;slug:string;nameAr:string;nameEn?:string|null;image:string|null};
type Store={id:string;slug:string;nameAr:string;nameEn?:string|null;city:string;coverImage:string|null;isVerified:boolean;avgRating:number;totalReviews:number};
const categoryNames:Record<string,string>={dates:"Saudi dates",honey:"Honey","oud-perfumes":"Oud & perfumes","abayas-accessories":"Abayas & accessories","home-decor":"Home décor","natural-products":"Natural products",kitchen:"Kitchen & food"};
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
 <section id="categories" className={s.section}><div className={s.heading}><div className={s.ornament}/><h2>Shop by category</h2><p>Find the flavours, crafts and treasures of Saudi Arabia.</p></div>
 {categoryError?<p role="alert">Categories could not be loaded.</p>:categories===null?<p role="status">Loading categories…</p>:<div className={s.grid}>{categories.map(c=>{const photo=c.image?.startsWith("/images/categories/")?c.image:homeImages.categories[c.slug];return <a key={c.id} href={"/marketplace?category="+encodeURIComponent(c.slug)} className={s.card+" "+s.category}><div className={s.categoryMedia}>{photo&&<Image src={photo} alt="" fill sizes="(max-width:767px) 50vw, 25vw"/>}</div><strong>{c.nameEn?.trim()||categoryNames[c.slug]||c.nameAr}</strong></a>})}</div>}
 <p className={s.note}>Category links currently open the Arabic marketplace.</p></section>
 <section id="souk" className={s.section}><div className={s.heading}><div className={s.ornament}/><h2>The Heritage Souk</h2><p>Welcome! Take a stroll and discover something special.</p></div><div className={s.souk}><div className={s.gateReuse} dir="rtl"><MobileHeritageGate welcome="Welcome to our Souk"/><DesktopHeritageGate welcome="Welcome to our Souk"/></div>
 {storeError?<p role="alert">Shops could not be loaded.</p>:stores===null?<p role="status">Loading local shops…</p>:stores.length===0?<p>No featured shops are available yet.</p>:<div className={s.soukGrid}>{stores.map(store=><a key={store.id} className={s.stall} href={"/store/"+encodeURIComponent(store.slug)}><div className={s.roof}/><div className={s.stallPhoto}>{store.coverImage&&<img src={store.coverImage} alt="" loading="lazy" decoding="async"/>}</div><div className={s.sign}><bdi>{store.nameEn?.trim()||store.nameAr}</bdi></div><div className={s.stallInfo}><bdi>{store.city}</bdi>{store.isVerified&&<span>Verified shop</span>}<span>{store.totalReviews?store.avgRating.toFixed(1)+" / 5 ("+store.totalReviews+")":"New shop"}</span><span className={s.cta}>Visit shop →</span></div></a>)}</div>}
 <p className={s.note}>Shop pages are currently in Arabic. Delivery depends on each shop and your address.</p><a className={s.cta} href="/marketplace?view=stores#stores">Browse all shops (Arabic)</a></div></section>
 </div>;
}
