"use client";
import Link from "next/link";
import { Store, MapPin } from "lucide-react";
import { displayCity,displayName } from "@/lib/i18n/catalog-en";
import s from "@/app/en/english.module.css";
import ProductCard, { type MarketplaceProduct } from "@/components/marketplace/ProductCard";
export type EnglishStore={id:string;slug:string;nameAr:string;nameEn?:string|null;city:string;coverImage:string|null;logo?:string|null;isVerified:boolean;avgRating:number;totalReviews:number};
export type EnglishProduct = MarketplaceProduct;
export function EnglishStoreCard({store}:{store:EnglishStore}){
 return <Link prefetch={false} href={"/en/store/"+encodeURIComponent(store.slug)} className={s.stall}><div className={s.roof}/><div className={s.stallPhoto}><Store size={34} aria-hidden="true"/>{store.coverImage&&<img src={store.coverImage} alt="" loading="lazy" decoding="async" onError={e=>e.currentTarget.hidden=true}/>}</div><div className={s.sign}><bdi>{displayName(store)}</bdi></div><div className={s.stallInfo}><span><MapPin size={13} aria-hidden="true"/> <bdi>{displayCity(store.city)}</bdi></span>{store.isVerified&&<span>Verified shop</span>}<span>{store.totalReviews?store.avgRating.toFixed(1)+" / 5 ("+store.totalReviews+")":"New shop"}</span><span className={s.cta}>Visit shop →</span></div></Link>;
}
export function EnglishProductCard({ product }: { product: EnglishProduct }) {
  return <ProductCard product={product} english />;
}
