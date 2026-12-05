// components/marketplace/ProductCard.tsx
// بطاقة المنتج المشتركة: السوق، المتجر، المفضلة، المنتجات المشابهة، السلة.
"use client";
import Link from "next/link";
import { formatNumber } from "@/lib/i18n/format";
import { Check, Heart, ShoppingBag, ShoppingCart, Star } from "lucide-react";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { useCurrentUser } from "@/app/providers";
import { api, ApiError } from "@/lib/api-client";
import { addGuestCartLine, guestCartEnabled, readGuestCart } from "@/lib/guest-cart";
import { invalidateNavCounts } from "@/lib/nav-counts";
import type { ProductDetail } from "@/components/product/types";
import { uiVars } from "@/components/ui/vars";
import s from "./card.module.css";

export interface MarketplaceProduct {
  id: string;
  nameAr: string;
  shortDescAr?: string | null;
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
  onCartAdded?: () => void;
}

export default function ProductCard({ product, badge, isFavorite, onToggleFavorite, onCartAdded }: ProductCardProps) {
  const { user, loading: userLoading, error: authError } = useCurrentUser();
  const inFlight = useRef(false);
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [message, setMessage] = useState("");
  const soldOut = unavailable || (typeof product.quantity === "number" && product.quantity <= 0);

  useEffect(() => {
    if (!added) return;
    const timer = window.setTimeout(() => setAdded(false), 2200);
    return () => window.clearTimeout(timer);
  }, [added]);

  async function quickAdd(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    if (soldOut || userLoading || inFlight.current) return;
    setMessage("");
    setAdded(false);
    if (authError) { setMessage("تعذّر التحقق من الجلسة. حاول مرة أخرى."); return; }
    if (!user && !guestCartEnabled) {
      const redirect = window.location.pathname + window.location.search;
      window.location.href = "/login?redirect=" + encodeURIComponent(redirect);
      return;
    }
    inFlight.current = true;
    setAdding(true);
    try {
      // Read on demand only: list payloads do not include variant IDs or full stock data.
      const { product: detail } = await api.get<{ product: ProductDetail & { status?: string } }>(`/api/products/${product.id}`);
      if (detail.subscriptionWarning || (detail.status && detail.status !== "ACTIVE")) {
        setUnavailable(true); setMessage("المنتج غير متاح حاليًا"); return;
      }
      if (detail.variants.length > 0) {
        if (detail.variants.every(variant => variant.quantity <= 0)) {
          setUnavailable(true); setMessage("نفدت الكمية");
        } else setMessage("اختر الخيار المطلوب من صفحة المنتج");
        return;
      }
      if (detail.quantity < 1) { setUnavailable(true); setMessage("نفدت الكمية"); return; }
      if (user) {
        await api.post("/api/cart", { productId: detail.id, quantity: 1 });
        invalidateNavCounts();
      } else {
        const existing = readGuestCart().find(line => line.productId === detail.id && !line.variantId);
        if ((existing?.quantity ?? 0) >= Math.min(detail.quantity, 99)) {
          setMessage("بلغت الكمية المتاحة في السلة"); return;
        }
        addGuestCartLine({ productId: detail.id, quantity: 1, maxQuantity: detail.quantity,
          storeId: detail.store.id, storeName: detail.store.nameAr, name: detail.nameAr,
          image: detail.mainImage ?? detail.productImages[0]?.thumbnailUrl ?? null });
      }
      setAdded(true);
      onCartAdded?.();
    } catch (error) {
      setMessage(error instanceof ApiError ? error.message : "تعذّرت إضافة المنتج للسلة");
    } finally {
      inFlight.current = false;
      setAdding(false);
    }
  }

  const description = product.shortDescAr?.trim();
  const { price, comparePrice } = product;
  const hasDiscount = typeof comparePrice === "number" && comparePrice > price;
  const discount =
    comparePrice && comparePrice > price ? Math.round((1 - price / comparePrice) * 100) : 0;

  return (
    <div className={s.wrap} style={uiVars}>
      <div className={s.ticket}>
      <Link href={`/products/${product.id}`} prefetch={false} className={`${s.card} ${s.withQuickAdd} ${hasDiscount ? s.saleCard : ""}`}>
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
          {hasDiscount && <span className={s.tagSale}>{discount > 0 ? `خصم ${formatNumber(discount)}٪` : "عرض"}</span>}
        </span>

        <span className={s.body}>
          <span className={s.name} dir="auto">{product.nameAr}</span>
          {description && <span className={s.description} dir="auto">{description}</span>}
          <span className={s.storeMeta}>
            <bdi className={s.store}>{product.store.nameAr}</bdi>
            {product.store.city && <bdi className={s.storeCity}>{product.store.city}</bdi>}
          </span>
          {product.totalReviews > 0 && (
            <span className={s.rating}>
              <Star size={14} strokeWidth={1.8} fill="currentColor" aria-hidden="true" />
              {formatNumber(product.avgRating, "ar", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} ({formatNumber(product.totalReviews)})
            </span>
          )}
          {badge && (
            <span className={s.tags}><span className={s.tag}>{badge}</span></span>
          )}
        </span>

        <span className={s.foot}>
          {hasDiscount && <span className={s.compare}><bdi>{formatNumber(comparePrice)}</bdi><small> ر.س</small></span>}
          <span className={s.price}>
            <bdi>{formatNumber(price)}</bdi><small>ر.س</small>
          </span>
          {typeof product.quantity === "number" && (
            <span className={`${s.stock} ${product.quantity <= 0 ? s.stockOut : ""}`}>
              {product.quantity > 0 ? `المتوفر: ${formatNumber(product.quantity)}` : "نفدت الكمية"}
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
          onClick={(event) => { event.preventDefault(); event.stopPropagation(); onToggleFavorite(product.id); }}
        >
          <Heart size={18} strokeWidth={1.8} fill={isFavorite ? "currentColor" : "none"} />
        </button>
      )}
      <button type="button" className={`${s.quickAdd} ${added ? s.quickAdded : ""}`}
        disabled={soldOut || userLoading || adding} aria-busy={adding}
        aria-label={soldOut ? `غير متاح: ${product.nameAr}` : `إضافة ${product.nameAr} إلى السلة`}
        title={soldOut ? "نفدت الكمية أو المنتج غير متاح" : "إضافة إلى السلة"} onClick={quickAdd}>
        <span className={s.quickFace}>
          {added ? <Check size={15} aria-hidden="true" /> : <ShoppingCart size={15} aria-hidden="true" />}
          <span>{soldOut ? "نفد" : adding ? "..." : added ? "تم" : "أضف"}</span>
        </span>
      </button>
      </div>
      <span role="status" className={message ? s.quickMessage : s.quickLive}>{message || (added ? "تمت الإضافة إلى السلة" : "")}</span>
    </div>
  );
}
