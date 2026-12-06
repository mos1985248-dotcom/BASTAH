// components/store/StoreHero.tsx
"use client";
import DemoStallBadge from "@/components/catalog/DemoStallBadge";
import { DEMO_STALL_NOTICE_AR, DEMO_STALL_NOTICE_EN, isDemoStall } from "@/lib/demo-stalls";
import { useEffect } from "react";
import Image from "next/image";
import { canOptimizePublicImage } from "@/lib/public-image";
import { api } from "@/lib/api-client";
import { displayCity } from "@/lib/i18n/catalog-en";
import { displayStoreName, displayStoreNameLanguage } from "@/lib/i18n/store-name-en";
import { BadgeCheck, MapPin, Play, Truck } from "lucide-react";
import { t } from "@/theme";
import { uiVars } from "@/components/ui/vars";
import { useStoreFollow } from "@/hooks/useStoreFollow";
import { yearsActiveFrom } from "@/lib/store-helpers";
import { storeBioLabel } from "@/lib/store-bio-label";
import { storeLocalLabel } from "@/lib/store-local-label";
import StoreInfoGrid from "./StoreInfoGrid";
import StoreHeroActions from "./StoreHeroActions";
import type { StoreDetail } from "./types";
import s from "./hero.module.css";
import { resolveStoreVideo } from "@/lib/store-video";

export default function StoreHero({ store, english = false }: { store: StoreDetail; english?: boolean }) {
  const { following, followers, busy, toggle } = useStoreFollow(
    store.slug,
    !!store.isFollowing,
    store.totalFollowers,
    english ? `/en/store/${encodeURIComponent(store.slug)}` : `/store/${store.slug}`,
    english,
  );
  useEffect(() => {
    if (english) api.post(`/api/stores/${encodeURIComponent(store.slug)}/visit${window.location.search}`, {}).catch(() => {});
  }, [english, store.slug]);
  const name = english ? displayStoreName(store) : store.nameAr;
  const years = yearsActiveFrom(store.createdAt);
  const initial = name.trim().charAt(0);
  const info = store.publicInfo;
  const bioLabel = storeBioLabel(store);
  const localLabel = storeLocalLabel(store);
  const video = resolveStoreVideo(info?.videoUrl);
  const cover = store.coverImage;
  const optimizedCover = cover && canOptimizePublicImage(cover) ? cover : null;

  const stats: { value: string; label: string }[] = [
    ...(store.totalProducts > 0 ? [{ value: String(store.totalProducts), label: english ? "Products" : "منتج" }] : []),
    ...(store.totalReviews > 0 && store.avgRating > 0
      ? [{ value: store.avgRating.toFixed(1), label: english ? `${store.totalReviews} reviews` : `${store.totalReviews} مراجعة` }]
      : []),
    ...(followers > 0 ? [{ value: String(followers), label: english ? "Followers" : "متابع" }] : []),
  ];

  return (
    <section className={s.section} style={{ ...uiVars, maxWidth: t.layout.containerMaxWidth, direction: "inherit" }}>
      <div className={s.frame}>
        <div className={s.awning} aria-hidden="true" />
        <div className={s.cover} style={cover && !optimizedCover ? { backgroundImage: `url(${cover})` } : undefined} aria-hidden="true">
          {optimizedCover && <Image src={optimizedCover} alt="" fill priority sizes="(max-width: 1440px) 100vw, 1440px" style={{ objectFit: "cover" }} />}
          {!cover && <span className={s.coverInitial} style={{ fontFamily: t.typography.fontFamily.display }}>{initial}</span>}
        </div>

        <div className={s.body}>
          <span className={s.logo} style={store.logo ? { backgroundImage: `url(${store.logo})` } : undefined} aria-hidden="true">
            {!store.logo && initial}
          </span>

          <div className={s.identity}>
            <h1 id={english ? "english-shop-name" : undefined} className={s.name} style={english ? undefined : { fontFamily: t.typography.fontFamily.display }}>
              <bdi lang={english ? displayStoreNameLanguage(store) : undefined}>{name}</bdi>
              {store.isVerified && <BadgeCheck size={24} strokeWidth={1.9} className={s.verified} aria-label={english ? "Verified stall" : "بسطة موثّقة"} />}
            </h1>
            <DemoStallBadge slug={store.slug} isDemo={store.isDemo} english={english} />
            {isDemoStall(store.slug, store.isDemo) && <p>{english ? DEMO_STALL_NOTICE_EN : DEMO_STALL_NOTICE_AR}</p>}
            {store.totalOrders === 0 && <span className={s.localLabel}>{english ? "New stall" : "بسطة جديدة"}</span>}
            {!english && <span className={s.nameOrnament} aria-hidden="true" />}
            <p className={s.meta}>
              <span className={s.locationMeta}>
                <span className={s.metaItem}>
                  <MapPin size={15} strokeWidth={1.9} aria-hidden="true" />
                  <bdi>{english ? (displayCity(store.city) || "Saudi Arabia") : (store.city ?? "المملكة العربية السعودية")}{store.region && (!english || store.region !== store.city) ? `${english ? ", " : "، "}${english ? displayCity(store.region) : store.region}` : ""}</bdi>
                </span>
                <bdi className={s.localLabel}>{english ? "Local Saudi stall" : localLabel}</bdi>
              </span>
              <span className={s.metaItem}>
                <Truck size={15} strokeWidth={1.9} aria-hidden="true" />
                {english ? "Delivery within Saudi Arabia, where available" : "التوصيل داخل السعودية حسب التغطية"}
              </span>
              {years > 0 && <span>{english ? `Active for ${years} ${years === 1 ? "year" : "years"}` : `نشط منذ ${years} ${years === 1 ? "سنة" : "سنوات"}`}</span>}
              {video && (
                <a href="#store-story-video" className={s.metaItem}>
                  <Play size={14} strokeWidth={1.9} aria-hidden="true" />
                  {english ? "Video tour" : "جولة بالفيديو"}
                </a>
              )}
            </p>
            {store.shortDesc?.trim() && (
              <div className={s.bio}>
                <span className={s.bioBadge}>{english ? "From the seller" : bioLabel}</span>
                <p className={s.desc} dir="auto" lang={english && /\p{Script=Arabic}/u.test(store.shortDesc) ? "ar" : undefined}>{store.shortDesc}</p>
              </div>
            )}
          </div>

          <StoreHeroActions english={english} store={store} following={following} busy={busy} onToggleFollow={toggle} />
        </div>

        <StoreInfoGrid english={english} store={store} />

        {stats.length > 0 && <ul className={s.stats}>
          {stats.map((st) => (
            <li key={st.label} className={s.stat}>
              <span className={s.statValue}>{st.value}</span>
              <span className={s.statLabel}>{st.label}</span>
            </li>
          ))}
        </ul>}
      </div>
    </section>
  );
}
