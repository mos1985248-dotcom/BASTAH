// components/product/ProductStoreCard.tsx
"use client";
import { BadgeCheck, Star, Users } from "lucide-react";
import { displayCity } from "@/lib/i18n/catalog-en";
import { displayStoreName, displayStoreNameLanguage } from "@/lib/i18n/store-name-en";
import { uiVars } from "@/components/ui/vars";
import { useStoreFollow } from "@/hooks/useStoreFollow";
import type { ProductStore } from "./types";
import s from "./extras.module.css";

export default function ProductStoreCard({ store, redirectPath, english = false }: { store: ProductStore; redirectPath: string; english?: boolean }) {
  const { following, followers, busy, toggle } = useStoreFollow(
    store.slug,
    !!store.isFollowing,
    store.totalFollowers,
    redirectPath,
    english,
  );
  const name = english ? displayStoreName(store) : store.nameAr;
  const initial = name.trim().charAt(0);
  const href = `${english ? "/en" : ""}/store/${encodeURIComponent(store.slug)}`;
  const city = english ? displayCity(store.city) : "";

  return (
    <div className={s.store} style={uiVars}>
      <span className={s.storeLogo} style={store.logo ? { backgroundImage: `url(${store.logo})` } : undefined} aria-hidden="true">
        {!store.logo && initial}
      </span>
      <div className={s.storeBody}>
        <a href={href} className={s.storeName}>
          <bdi lang={english ? displayStoreNameLanguage(store) : undefined}>{name}</bdi>
          {store.isVerified && <BadgeCheck size={17} strokeWidth={1.9} aria-label={english ? "Verified stall" : "متجر موثّق"} />}
        </a>
        <div className={s.storeMeta}>
          {store.totalReviews > 0 && (
            <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
              <Star size={13} strokeWidth={1.8} fill="currentColor" aria-hidden="true" />
              {store.avgRating.toFixed(1)} ({store.totalReviews})
            </span>
          )}
          <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
            <Users size={13} strokeWidth={1.8} aria-hidden="true" />
            {followers} {english ? (followers === 1 ? "follower" : "followers") : "متابع"}
          </span>
          {city && <bdi>{city}</bdi>}
        </div>
      </div>
      <div className={s.storeActions}>
        <button
          type="button"
          className={`${s.pill} ${following ? s.pillOn : ""}`}
          onClick={toggle}
          disabled={busy}
          aria-pressed={following}
          aria-label={english ? (following ? "Unfollow stall" : "Follow stall") : following ? "إلغاء متابعة المتجر" : "متابعة المتجر"}
        >
          {english ? (following ? "Following" : "Follow") : following ? "بالمتابعة" : "متابعة"}
        </button>
        <a href={href} className={s.pill}>{english ? "Visit stall" : "عرض المتجر"}</a>
      </div>
    </div>
  );
}
