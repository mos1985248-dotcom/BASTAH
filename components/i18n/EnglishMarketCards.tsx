"use client";
import Link from "next/link";
import { ShoppingBag, Store, Star, MapPin } from "lucide-react";
import { displayCity,displayName,sar } from "@/lib/i18n/catalog-en";
import s from "@/app/en/english.module.css";
export type EnglishStore={id:string;slug:string;nameAr:string;nameEn?:string|null;city:string;coverImage:string|null;logo?:string|null;isVerified:boolean;avgRating:number;totalReviews:number};
export type EnglishProduct={id:string;nameAr:string;nameEn?:string|null;mainImage:string|null;price:number;comparePrice:number|null;quantity?:number;avgRating:number;totalReviews:number;store:{id:string;slug:string;nameAr:string;nameEn?:string|null;city:string}};
export function EnglishStoreCard({store}:{store:EnglishStore}){
 return <Link prefetch={false} href={"/en/store/"+encodeURIComponent(store.slug)} className={s.stall}><div className={s.roof}/><div className={s.stallPhoto}><Store size={34} aria-hidden="true"/>{store.coverImage&&<img src={store.coverImage} alt="" loading="lazy" decoding="async" onError={e=>e.currentTarget.hidden=true}/>}</div><div className={s.sign}><bdi>{displayName(store)}</bdi></div><div className={s.stallInfo}><span><MapPin size={13} aria-hidden="true"/> <bdi>{displayCity(store.city)}</bdi></span>{store.isVerified&&<span>Verified shop</span>}<span>{store.totalReviews?store.avgRating.toFixed(1)+" / 5 ("+store.totalReviews+")":"New shop"}</span><span className={s.cta}>Visit shop →</span></div></Link>;
}
export function EnglishProductCard({product:p}:{product:EnglishProduct}){
 return <Link prefetch={false} href={"/en/products/"+encodeURIComponent(p.id)} className={s.card+" "+s.productCard}><div className={s.productPhoto}><ShoppingBag size={34} aria-hidden="true"/>{p.mainImage&&<img src={p.mainImage} alt="" loading="lazy" decoding="async" onError={e=>e.currentTarget.hidden=true}/>}</div><div className={s.productBody}><small><bdi>{displayName(p.store)}</bdi> · <bdi>{displayCity(p.store.city)}</bdi></small><h3><bdi>{displayName(p)}</bdi></h3><strong>{sar(p.price)}</strong>{p.comparePrice&&p.comparePrice>p.price?<del>{sar(p.comparePrice)}</del>:null}{p.quantity!==undefined&&<p>{p.quantity>0?"In stock":"Out of stock"}</p>}{p.totalReviews>0&&<span><Star size={14} aria-hidden="true"/> {p.avgRating.toFixed(1)} ({p.totalReviews})</span>}</div></Link>;
}
