"use client";
import { englishStallDescription } from "@/lib/i18n/store-bio-en";
import DemoStallBadge from "@/components/catalog/DemoStallBadge";
import Link from "next/link";
import Image from "next/image";
import { useEffect, useState, type SyntheticEvent } from "react";
// components/home/StallCard.tsx
// بطاقة بسطة تراثية: اسم المتجر يظهر مرة واحدة فقط على اللافتة.
import { ArrowLeft, ArrowRight, BadgeCheck, Heart, MapPin, Star, Store } from "lucide-react";
import type { HomeStore } from "./StoreCard";
import s from "./stalls.module.css";

// Merchant images can come from external URLs. Keep the fallback available on load errors.
function hideFailedImage(event: SyntheticEvent<HTMLImageElement>) {
  event.currentTarget.hidden = true;
}

// Optimise known site assets and our public storage only. Keep existing lazy
// rendering for older merchant-hosted photos without expanding Next's allowlist.
function StallPhoto({ src, className, sizes, fill = false }: { src: string; className: string; sizes: string; fill?: boolean }) {
  const local = /^\/(?:demo-stalls|images)\/(?:[a-z0-9_-]+\/)*[a-z0-9_.-]+\.(?:png|jpe?g|webp|avif)$/i.test(src);
  const storage = /^https:\/\/[a-z0-9]+\.supabase\.co\/storage\/v1\/object\/public\/basita-media\/(?:stores|products)\//i.test(src);
  if (local || storage) {
    return <Image src={src} className={className} alt="" sizes={sizes}
      {...(fill ? { fill: true } : { width: 60, height: 60 })}
      onError={hideFailedImage} />;
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} className={className} alt="" loading="lazy" decoding="async" onError={hideFailedImage} />;
}

type EnglishText = { name: string; nameLang: "ar" | "en"; city: string; description?: string | null };

export default function StallCard({ store, fluid, reveal = false, compact = false, english }: { store: HomeStore; fluid?: boolean; reveal?: boolean; compact?: boolean; english?: EnglishText }) {
  const [favorite, setFavorite] = useState(false);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("bastah:fav-stores") || "[]") as unknown;
      setFavorite(Array.isArray(saved) && saved.includes(store.slug));
    } catch { setFavorite(false); }
  }, [store.slug]);
  const toggleFavorite = () => {
    try {
      const saved = JSON.parse(localStorage.getItem("bastah:fav-stores") || "[]") as unknown;
      const list = Array.isArray(saved) ? saved.filter((v): v is string => typeof v === "string") : [];
      const next = list.includes(store.slug) ? list.filter(v => v !== store.slug) : [...list, store.slug];
      localStorage.setItem("bastah:fav-stores", JSON.stringify(next));
      setFavorite(next.includes(store.slug));
    } catch { /* local storage may be disabled */ }
  };
  // Optional images are rendered only if the existing API supplies them.
  // Do not substitute repeated or invented product photos.
  const extended = store as HomeStore & {
    productImages?: string[];
    products?: Array<{ image?: string | null; imageUrl?: string | null; images?: string[] | null }>;
  };
  const productImages = (extended.productImages ?? extended.products?.flatMap((p) =>
    p.image ? [p.image] : p.imageUrl ? [p.imageUrl] : p.images?.slice(0, 1) ?? []
  ) ?? []).filter((url): url is string => typeof url === "string" && url.length > 0).slice(0, 3);
  const hasProducts = productImages.length > 0;
  const name = english?.name ?? store.nameAr;
  const city = english?.city ?? store.city;
  const desc = english ? englishStallDescription(english.description, store.shortDesc) : store.shortDesc;
  const rating = store.totalReviews > 0 ? `${store.avgRating.toFixed(1)} (${store.totalReviews})` : english ? "No reviews yet" : "جديد";
  const ratingLabel = english
    ? store.totalReviews > 0 ? `Rated ${store.avgRating.toFixed(1)} out of 5, ${store.totalReviews} reviews` : "Not yet reviewed"
    : store.totalReviews > 0 ? `التقييم ${store.avgRating.toFixed(1)} من 5، ${store.totalReviews} تقييم` : "لا توجد تقييمات بعد";
  const nameSign = (
    <span className={s.woodSign}>
      <span className={s.name}>
        <span className={s.nameText} title={compact ? name : undefined}>{english ? <bdi lang={english.nameLang}>{name}</bdi> : name}</span>
        {store.isVerified && <BadgeCheck size={16} strokeWidth={1.9} className={s.verified} aria-label={english ? "Verified stall" : "متجر موثّق"} />}
      </span>
    </span>
  );
  return (
    <div className={`${s.stall} ${fluid ? s.fluid : ""} ${compact ? s.compact : ""}`} dir={english ? "ltr" : undefined} data-home-reveal={reveal ? "" : undefined}>
      <button type="button" className={`${s.favorite} ${favorite ? s.favoriteActive : ""}`}
        onClick={toggleFavorite} aria-pressed={favorite}
        aria-label={english
          ? favorite ? `Remove ${name} from favourites on this device` : `Save ${name} to favourites on this device`
          : favorite ? `إزالة ${name} من المفضلة على هذا الجهاز` : `حفظ ${name} في المفضلة على هذا الجهاز`}
        title={english ? "Favourites are saved on this device only" : "مفضلة المتاجر محفوظة على هذا الجهاز فقط"}>
        <Heart size={18} fill={favorite ? "currentColor" : "none"} strokeWidth={2} />
      </button>
      <Link prefetch={false} href={english ? `/en/store/${encodeURIComponent(store.slug)}` : `/store/${store.slug}`} className={s.stallLink} aria-label={english ? `Explore ${name}` : `ادخل بسطة ${name}`}>
      <span className={s.stallRoof} aria-hidden="true">
        <span className={s.roofEdge} />
      </span>
      <span className={s.stallFrame}>
        <span className={s.stallScene}>
          <span className={s.cover} aria-hidden="true">
            <span className={s.coverMark}><Store size={30} strokeWidth={1.5} /></span>
            {store.coverImage && (
              <StallPhoto key={store.coverImage} className={s.coverImage} src={store.coverImage} fill
                sizes={fluid ? "(max-width: 767px) 46vw, (max-width: 1150px) 30vw, 360px" : "(max-width: 767px) 46vw, 300px"} />
            )}
          </span>
          <span className={s.sceneGlow} aria-hidden="true" />
          {!compact && nameSign}
          {hasProducts && (
            <span className={s.sceneProducts} aria-hidden="true">
              {productImages.map((url, i) => (
                <StallPhoto key={`${url}-${i}`} className={s.sceneProduct} src={url} sizes="(max-width: 767px) 40px, 56px" />
              ))}
            </span>
          )}
          <span className={s.counter} aria-hidden="true" />
        </span>
        {compact && nameSign}
        <span className={s.info}>
          <span className={s.infoTop}>
            <span className={s.logo} aria-hidden="true">
              <Store size={22} strokeWidth={1.7} />
              {store.logo && (
                <StallPhoto key={store.logo} className={s.logoImage} src={store.logo} fill sizes={compact ? "(max-width: 767px) 20px, 24px" : "40px"} />
              )}
            </span>
            {(!compact || city) && <span className={s.meta}>
              <MapPin size={14} strokeWidth={1.9} aria-hidden="true" />
              <span title={compact ? city : undefined}>{english ? <bdi>{city}</bdi> : city}</span>
            </span>}
            <span className={s.rating} aria-label={ratingLabel}>
              {(!english || store.totalReviews > 0) && <Star size={14} fill={store.totalReviews > 0 ? "currentColor" : "none"} strokeWidth={1.5} aria-hidden="true" />}
              {rating}
            </span>
          </span>
          <DemoStallBadge slug={store.slug} english={Boolean(english)} />
          {desc && <span className={s.desc}>{desc}</span>}
          <span className={s.enter}>
            <Store size={17} strokeWidth={1.9} aria-hidden="true" />
            {english ? "Visit stall" : "ادخل البسطة"}
            {english ? <ArrowRight size={17} strokeWidth={2} aria-hidden="true" /> : <ArrowLeft size={17} strokeWidth={2} aria-hidden="true" />}
          </span>
        </span>
      </span>
    </Link>
    </div>
  );
}
