"use client";

import { displayCity } from "@/lib/i18n/catalog-en";
import { displayStoreName, displayStoreNameLanguage } from "@/lib/i18n/store-name-en";
import StallCard from "@/components/home/StallCard";
import ProductCard, { type MarketplaceProduct } from "@/components/marketplace/ProductCard";

export type EnglishStore = {
  id: string;
  slug: string;
  nameAr: string;
  nameEn?: string | null;
  city: string;
  coverImage: string | null;
  logo?: string | null;
  shortDesc?: string | null;
  shortDescEn?: string | null;
  isVerified: boolean;
  avgRating: number;
  totalReviews: number;
};
export type EnglishProduct = MarketplaceProduct;

export function EnglishWalkwayStall({ store }: { store: EnglishStore }) {
  return <StallCard store={{ ...store, logo: store.logo ?? null, shortDesc: store.shortDesc ?? null }} compact english={{
    name: displayStoreName(store), nameLang: displayStoreNameLanguage(store), city: displayCity(store.city), description: store.shortDescEn,
  }} />;
}

export function EnglishProductCard({ product }: { product: EnglishProduct }) {
  return <ProductCard product={product} english />;
}
