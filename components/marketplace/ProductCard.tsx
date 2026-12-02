// components/marketplace/ProductCard.tsx
// بطاقة المنتج المشتركة: السوق، المتجر، المفضلة، المنتجات المشابهة، السلة.
"use client";
import Link from "next/link";
import { Heart, ShoppingBag, Star } from "lucide-react";
import { uiVars } from "@/components/ui/vars";
import s from "./card.module.css";

export interface MarketplaceProduct {
  id: string;
  nameAr: string;
  mainImage: string | null;
  price: number;
  quantity?: number;
  comparePrice: number | null;
  avgRating: number;
  totalReviews: number;
  store: { id: string; nameAr: string; slug: string; city: string };
}

interface ProductCardProps {
  product: MarketplaceProduct;
  /** شارة اختيارية أعلى الصورة (مثال: "الأكثر مبيعاً") — لا تُعرض إن لم تُمرَّر */
  badge?: string;
  /** إظهار زر المفضلة أعلى الصورة — اختياري، لا يظهر بدون تمرير onToggleFavorite */
  isFavorite?: boolean;
  onToggleFavorite?: (productId: string) => void;
}

export default function ProductCard({ product, badge, isFavorite, onToggleFavorite }: ProductCardProps) {
  const { price, comparePrice } = product;
  const hasDiscount = typeof comparePrice === "number" && comparePrice > price;
  const discount =
    comparePrice && comparePrice > price ? Math.round((1 - price / comparePrice) * 100) : 0;

  return (
    <div className={s.wrap} style={uiVars}>
      <Link href={`/products/${product.id}`} prefetch={false} className={`${s.card} ${hasDiscount ? s.saleCard : ""}`}>
        <span
          className={s.media}
        >
          <ShoppingBag size={40} strokeWidth={1.3} aria-hidden="true" />
          {product.mainImage && (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={product.mainImage} src={product.mainImage} alt="" loading="lazy" decoding="async"
              style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }}
              onError={event => { event.currentTarget.style.display = "none"; }} />
          )}
          {hasDiscount && <span className={s.tagSale}>{discount > 0 ? `خصم ${discount}%` : "عرض"}</span>}
        </span>

        <span className={s.body}>
          <span className={s.name}>
            {product.nameAr}
          </span>
          <span className={s.store}>
            {product.store.nameAr} · {product.store.city}
          </span>
          {product.totalReviews > 0 && (
            <span className={s.rating}>
              <Star size={14} strokeWidth={1.8} fill="currentColor" aria-hidden="true" />
              {product.avgRating.toFixed(1)} ({product.totalReviews})
            </span>
          )}
          {badge && (
            <span className={s.tags}><span className={s.tag}>{badge}</span></span>
          )}
        </span>

        <span className={s.foot}>
          {hasDiscount && <span className={s.compare}>{comparePrice}<small> ر.س</small></span>}
          <span className={s.price}>
            {price}<small>ر.س</small>
          </span>
          {typeof product.quantity === "number" && (
            <span className={`${s.stock} ${product.quantity <= 0 ? s.stockOut : ""}`}>
              {product.quantity > 0 ? `المتوفر: ${product.quantity}` : "نفدت الكمية"}
            </span>
          )}
        </span>
      </Link>

      {onToggleFavorite && (
        <button
          type="button"
          className={`${s.fav} ${isFavorite ? s.favOn : ""}`}
          aria-label={isFavorite ? "إزالة من المفضلة" : "إضافة للمفضلة"}
          aria-pressed={Boolean(isFavorite)}
          onClick={() => onToggleFavorite(product.id)}
        >
          <Heart size={18} strokeWidth={1.8} fill={isFavorite ? "currentColor" : "none"} />
        </button>
      )}
    </div>
  );
}
