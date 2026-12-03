"use client";

import Link from "next/link";
import { ArrowUpRight, BadgeCheck, MapPin, Star, Store } from "lucide-react";
import { displayCity } from "@/lib/i18n/catalog-en";
import { displayStoreName, displayStoreNameLanguage } from "@/lib/i18n/store-name-en";
import StallCard from "@/components/home/StallCard";
import ProductCard, { type MarketplaceProduct } from "@/components/marketplace/ProductCard";
import s from "@/app/en/english.module.css";

export type EnglishStore = {
  id: string;
  slug: string;
  nameAr: string;
  nameEn?: string | null;
  city: string;
  coverImage: string | null;
  logo?: string | null;
  shortDescEn?: string | null;
  isVerified: boolean;
  avgRating: number;
  totalReviews: number;
};
export type EnglishProduct = MarketplaceProduct;

export function EnglishWalkwayStall({ store }: { store: EnglishStore }) {
  return <StallCard store={{ ...store, logo: store.logo ?? null, shortDesc: null }} compact english={{
    name: displayStoreName(store), nameLang: displayStoreNameLanguage(store), city: displayCity(store.city), description: store.shortDescEn,
  }} />;
}

export function EnglishStoreCard({ store }: { store: EnglishStore }) {
  const city = displayCity(store.city);
  const cover = store.coverImage || store.logo;
  return (
    <Link prefetch={false} href={`/en/store/${encodeURIComponent(store.slug)}`} className={s.stall}>
      <div className={s.roof} aria-hidden="true" />
      <div className={s.stallPhoto}>
        <Store size={34} aria-hidden="true" />
        {cover && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={cover} alt="" loading="lazy" decoding="async" className={!store.coverImage ? s.logoFallback : undefined} onError={event => { event.currentTarget.hidden = true; }} />
        )}
        {city && <span className={s.stallCity}><MapPin size={13} aria-hidden="true" /><bdi>{city}</bdi></span>}
      </div>
      <div className={s.stallInfo}>
        <h3 className={s.stallName}><bdi lang={displayStoreNameLanguage(store)}>{displayStoreName(store)}</bdi></h3>
        {(store.isVerified || store.totalReviews > 0) && (
          <div className={s.stallSignals}>
            {store.isVerified && <span><BadgeCheck size={15} aria-hidden="true" /> Verified stall</span>}
            {store.totalReviews > 0 && <span><Star size={14} aria-hidden="true" /> {store.avgRating.toFixed(1)} / 5 ({store.totalReviews})</span>}
          </div>
        )}
        <span className={s.stallLink}>Explore this stall <ArrowUpRight size={15} aria-hidden="true" /></span>
      </div>
    </Link>
  );
}

export function EnglishProductCard({ product }: { product: EnglishProduct }) {
  return <ProductCard product={product} english />;
}
