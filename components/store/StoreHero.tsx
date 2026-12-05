// components/store/StoreHero.tsx
"use client";
import { BadgeCheck, MapPin, Play, Truck } from "lucide-react";
import { t } from "@/theme";
import { formatCount, formatNumber } from "@/lib/i18n/format";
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

export default function StoreHero({ store }: { store: StoreDetail }) {
  const { following, followers, busy, toggle } = useStoreFollow(
    store.slug,
    !!store.isFollowing,
    store.totalFollowers,
    `/store/${store.slug}`,
  );
  const years = yearsActiveFrom(store.createdAt);
  const initial = store.nameAr.trim().charAt(0);
  const info = store.publicInfo;
  const bioLabel = storeBioLabel(store);
  const localLabel = storeLocalLabel(store);
  const video = resolveStoreVideo(info?.videoUrl);

  const stats: { value: string; label: string }[] = [
    { value: formatNumber(store.totalProducts), label: "المنتجات" },
    { value: `${formatNumber(store.totalOrders)}+`, label: "الطلبات المكتملة" },
    ...(store.totalReviews > 0
      ? [{ value: formatNumber(store.avgRating, "ar", { minimumFractionDigits: 1, maximumFractionDigits: 1 }), label: formatCount(store.totalReviews, "review") }]
      : []),
    { value: formatNumber(followers), label: "المتابعون" },
  ];

  return (
    <section className={s.section} style={{ ...uiVars, maxWidth: t.layout.containerMaxWidth, direction: "inherit" }}>
      <div className={s.frame}>
        <div className={s.awning} aria-hidden="true" />
        <div className={s.cover} style={store.coverImage ? { backgroundImage: `url(${store.coverImage})` } : undefined} aria-hidden="true">
          {!store.coverImage && <span className={s.coverInitial} style={{ fontFamily: t.typography.fontFamily.display }}>{initial}</span>}
        </div>

        <div className={s.body}>
          <span className={s.logo} style={store.logo ? { backgroundImage: `url(${store.logo})` } : undefined} aria-hidden="true">
            {!store.logo && initial}
          </span>

          <div className={s.identity}>
            <h1 className={s.name} style={{ fontFamily: t.typography.fontFamily.display }}>
              <bdi>{store.nameAr}</bdi>
              {store.isVerified && <BadgeCheck size={24} strokeWidth={1.9} className={s.verified} aria-label="بسطة موثّقة" />}
            </h1>
            <span className={s.nameOrnament} aria-hidden="true" />
            <p className={s.meta}>
              <span className={s.locationMeta}>
                <span className={s.metaItem}>
                  <MapPin size={15} strokeWidth={1.9} aria-hidden="true" />
                  <bdi>{store.city ?? "المملكة العربية السعودية"}{store.region ? `، ${store.region}` : ""}</bdi>
                </span>
                <bdi className={s.localLabel}>{localLabel}</bdi>
              </span>
              <span className={s.metaItem}>
                <Truck size={15} strokeWidth={1.9} aria-hidden="true" />
                يشحن إلى {info?.shippingCoverage ?? "كل مناطق المملكة"}
              </span>
              {years > 0 && <span>نشط منذ {formatCount(years, "year")}</span>}
              {video && (
                <a href="#store-story-video" className={s.metaItem}>
                  <Play size={14} strokeWidth={1.9} aria-hidden="true" />
                  جولة بالفيديو
                </a>
              )}
            </p>
            {store.shortDesc?.trim() && (
              <div className={s.bio}>
                <span className={s.bioBadge}>{bioLabel}</span>
                <p className={s.desc} dir="auto">{store.shortDesc}</p>
              </div>
            )}
          </div>

          <StoreHeroActions store={store} following={following} busy={busy} onToggleFollow={toggle} />
        </div>

        <StoreInfoGrid store={store} />

        <ul className={s.stats}>
          {stats.map((st) => (
            <li key={st.label} className={s.stat}>
              <span className={s.statValue}>{st.value}</span>
              <span className={s.statLabel}>{st.label}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
