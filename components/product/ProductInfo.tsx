// components/product/ProductInfo.tsx
"use client";
import DemoStallBadge from "@/components/catalog/DemoStallBadge";
import { useState } from "react";
import { BadgeCheck, Check, Heart, Share2, Star } from "lucide-react";
import { uiVars } from "@/components/ui/vars";
import Badge from "@/components/ui/Badge";
import { displayName } from "@/lib/i18n/catalog-en";
import { displayStoreName, displayStoreNameLanguage } from "@/lib/i18n/store-name-en";
import { shareContent } from "@/lib/share";
import type { ProductDetail } from "./types";
import s from "./buy.module.css";

export default function ProductInfo({
  product,
  isFavorite,
  onToggleFavorite,
  english = false,
}: {
  product: Pick<ProductDetail, "nameAr" | "nameEn" | "descAr" | "totalReviews" | "avgRating" | "totalSold" | "isHandmade"> & {
    descEn?: string | null;
    store: Pick<ProductDetail["store"], "nameAr" | "nameEn" | "slug" | "isVerified">;
  };
  english?: boolean;
  isFavorite?: boolean;
  onToggleFavorite?: () => void;
}) {
  const tr = (ar: string, en: string) => english ? en : ar;
  const title = english ? displayName(product) : product.nameAr;
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    const result = await shareContent({ title, text: english ? product.descEn || title : product.descAr ?? title });
    if (result === "copied") {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className={s.info} style={uiVars}>
      <div className={s.topRow}>
        <a href={`${english ? "/en" : ""}/store/${encodeURIComponent(product.store.slug)}`} className={s.storeLink}>
          {english ? <bdi lang={displayStoreNameLanguage(product.store)}>{displayStoreName(product.store)}</bdi> : product.store.nameAr}
          {product.store.isVerified && <BadgeCheck size={16} strokeWidth={1.9} aria-label={tr("متجر موثّق", "Verified stall")} />}
        </a>
        <div className={s.tools}>
          <button type="button" className={s.iconBtn} onClick={handleShare} aria-label={copied ? tr("تم نسخ الرابط", "Link copied") : tr("مشاركة", "Share product")}>
            {copied ? <Check size={18} strokeWidth={2} /> : <Share2 size={18} strokeWidth={1.8} />}
          </button>
          {onToggleFavorite && (
            <button
              type="button"
              className={`${s.iconBtn} ${isFavorite ? s.iconOn : ""}`}
              onClick={onToggleFavorite}
              aria-pressed={Boolean(isFavorite)}
              aria-label={isFavorite ? tr("إزالة من المفضلة", "Remove from favourites") : tr("إضافة للمفضلة", "Save to favourites")}
            >
              <Heart size={18} strokeWidth={1.8} fill={isFavorite ? "currentColor" : "none"} />
            </button>
          )}
        </div>
      </div>

      <DemoStallBadge slug={product.store.slug} english={english} />
      <h1 className={s.name}><bdi lang={english && !product.nameEn && /\p{Script=Arabic}/u.test(title) ? "ar" : undefined}>{title}</bdi></h1>

      <div className={s.meta}>
        {product.totalReviews > 0 && (
          <span className={s.rating}>
            <Star size={16} strokeWidth={1.8} fill="currentColor" aria-hidden="true" />
            {product.avgRating.toFixed(1)}
            <span style={{ fontWeight: 400, color: "var(--ui-ink-muted)" }}>({product.totalReviews} {tr("مراجعة", product.totalReviews === 1 ? "review" : "reviews")})</span>
          </span>
        )}
        {product.totalSold > 0 && <span>{tr(`تم بيع ${product.totalSold} قطعة`, `${product.totalSold} sold`)}</span>}
        {product.isHandmade && <Badge tone="gold">{tr("صناعة يدوية", "Handmade")}</Badge>}
      </div>
    </div>
  );
}
