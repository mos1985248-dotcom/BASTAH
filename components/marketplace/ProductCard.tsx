// components/marketplace/ProductCard.tsx
// بطاقة المنتج المشتركة: السوق، المتجر، المفضلة، المنتجات المشابهة، السلة.
"use client";
import DemoStallBadge from "@/components/catalog/DemoStallBadge";
import { DEMO_STALL_NOTICE_AR, DEMO_STALL_NOTICE_EN, isDemoStall } from "@/lib/demo-stalls";
import Link from "next/link";
import Image from "next/image";
import { canOptimizePublicImage } from "@/lib/public-image";
import { formatNumber } from "@/lib/format-number";
import { Check, Heart, ShoppingBag, ShoppingCart, Star } from "lucide-react";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { useCurrentUser } from "@/app/providers";
import { api, ApiError } from "@/lib/api-client";
import { addGuestCartLine, guestCartEnabled, readGuestCart } from "@/lib/guest-cart";
import { invalidateNavCounts } from "@/lib/nav-counts";
import type { ProductDetail } from "@/components/product/types";
import { displayCity, displayName, sar } from "@/lib/i18n/catalog-en";
import { displayStoreName } from "@/lib/i18n/store-name-en";
import { uiVars } from "@/components/ui/vars";
import s from "./card.module.css";

export interface MarketplaceProduct {
  id: string;
  nameAr: string;
  nameEn?: string | null;
  excerpt?: string | null;
  mainImage: string | null;
  price: number;
  quantity?: number;
  totalSold?: number;
  comparePrice: number | null;
  avgRating: number;
  totalReviews: number;
  store: { id: string; nameAr: string; nameEn?: string | null; slug: string; isDemo?: boolean; city: string };
}

interface ProductCardProps {
  product: MarketplaceProduct;
  /** شارة اختيارية أعلى الصورة (مثال: "الأكثر مبيعاً") — لا تُعرض إن لم تُمرَّر */
  badge?: string;
  /** إظهار زر المفضلة أعلى الصورة — اختياري، لا يظهر بدون تمرير onToggleFavorite */
  isFavorite?: boolean;
  onToggleFavorite?: (productId: string) => void;
  onCartAdded?: () => void;
  english?: boolean;
}

export default function ProductCard({ product, badge, isFavorite, onToggleFavorite, onCartAdded, english = false }: ProductCardProps) {
  const productName = english ? displayName(product) : product.nameAr;
  const productPath = `${english ? "/en" : ""}/products/${product.id}`;
  const stockMessage = english ? "Out of stock" : "نفدت الكمية";
  const { user, loading: userLoading, error: authError } = useCurrentUser();
  const inFlight = useRef(false);
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [message, setMessage] = useState("");
  const demo = isDemoStall(product.store.slug, product.store.isDemo);
  const soldOut = unavailable || (typeof product.quantity === "number" && product.quantity <= 0);

  useEffect(() => {
    if (!added) return;
    const timer = window.setTimeout(() => setAdded(false), 2200);
    return () => window.clearTimeout(timer);
  }, [added]);

  async function quickAdd(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    if (demo || soldOut || userLoading || inFlight.current) return;
    setMessage("");
    setAdded(false);
    if (authError) { setMessage(english ? "Could not verify your session. Try again." : "تعذّر التحقق من الجلسة. حاول مرة أخرى."); return; }
    if (!user && !guestCartEnabled) {
      const redirect = window.location.pathname + window.location.search;
      window.location.href = (english ? "/en/login?redirect=" : "/login?redirect=") + encodeURIComponent(redirect);
      return;
    }
    inFlight.current = true;
    setAdding(true);
    try {
      // Read on demand only: list payloads do not include variant IDs or full stock data.
      const { product: detail } = await api.get<{ product: ProductDetail & { status?: string } }>(`/api/products/${product.id}`);
      if (isDemoStall(detail.store.slug, detail.store.isDemo)) {
        setMessage(english ? DEMO_STALL_NOTICE_EN : DEMO_STALL_NOTICE_AR);
        return;
      }
      if (detail.subscriptionWarning || (detail.status && detail.status !== "ACTIVE")) {
        setUnavailable(true); setMessage(english ? "This product is currently unavailable" : "المنتج غير متاح حاليًا"); return;
      }
      if (detail.variants.length > 0) {
        if (detail.variants.every(variant => variant.quantity <= 0)) {
          setUnavailable(true); setMessage(stockMessage);
        } else setMessage(english ? "Select an option on the product page" : "اختر الخيار المطلوب من صفحة المنتج");
        return;
      }
      if (detail.quantity < 1) { setUnavailable(true); setMessage(stockMessage); return; }
      if (user) {
        await api.post("/api/cart", { productId: detail.id, quantity: 1 });
        invalidateNavCounts();
      } else {
        const existing = readGuestCart().find(line => line.productId === detail.id && !line.variantId);
        if ((existing?.quantity ?? 0) >= Math.min(detail.quantity, 99)) {
          setMessage(english ? "Your cart already holds the available quantity" : "بلغت الكمية المتاحة في السلة"); return;
        }
        addGuestCartLine({ productId: detail.id, quantity: 1, maxQuantity: detail.quantity,
          storeId: detail.store.id, storeName: english ? displayStoreName(detail.store) : detail.store.nameAr, name: english ? (product.nameEn?.trim() || displayName(detail)) : detail.nameAr,
          nameAr: detail.nameAr, nameEn: detail.nameEn || (english ? product.nameEn : undefined), storeNameAr: detail.store.nameAr, storeNameEn: displayStoreName(detail.store),
          image: detail.mainImage ?? detail.productImages[0]?.thumbnailUrl ?? null });
      }
      setAdded(true);
      onCartAdded?.();
    } catch (error) {
      setMessage(english ? "Could not add this product to the cart" : error instanceof ApiError ? error.message : "تعذّرت إضافة المنتج للسلة");
    } finally {
      inFlight.current = false;
      setAdding(false);
    }
  }

  const { price, comparePrice } = product;
  const hasDiscount = typeof comparePrice === "number" && comparePrice > price;
  const discount =
    comparePrice && comparePrice > price ? Math.round((1 - price / comparePrice) * 100) : 0;

  return (
    <div className={`${s.wrap} ${english ? s.englishTicket : ""}`} data-product-ticket dir={english ? "ltr" : "rtl"} style={uiVars}>
      <div className={s.ticket}>
      <Link href={productPath} prefetch={false} className={`${s.card} ${s.withQuickAdd} ${hasDiscount ? s.saleCard : ""}`}>
        <span
          className={s.media}
        >
          <ShoppingBag size={40} strokeWidth={1.3} aria-hidden="true" />
          {product.mainImage && (canOptimizePublicImage(product.mainImage) ? (
            <Image key={product.mainImage} src={product.mainImage} alt="" fill loading="lazy"
              sizes="(max-width: 767px) 96px, 94px" style={{ objectFit: "cover" }}
              onError={event => { event.currentTarget.style.display = "none"; }} />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={product.mainImage} src={product.mainImage} alt="" loading="lazy" decoding="async"
              style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }}
              onError={event => { event.currentTarget.style.display = "none"; }} />
          ))}
          {hasDiscount && <span className={s.tagSale}>{discount > 0 ? (english ? `${discount}% off` : `خصم ${discount}%`) : english ? "Offer" : "عرض"}</span>}
        </span>

        <span className={s.body}>
          <span className={s.name}>
            <bdi>{productName}</bdi>
          </span>
          {english && product.excerpt && <span className={s.excerpt}><bdi>{product.excerpt}</bdi></span>}
          <span className={s.store}>
            <bdi>{english ? displayStoreName(product.store) : product.store.nameAr}</bdi> · <bdi>{english ? displayCity(product.store.city) : product.store.city}</bdi>
          </span>
          <DemoStallBadge slug={product.store.slug} isDemo={product.store.isDemo} english={english} />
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
          {hasDiscount && <span className={s.compare}>{english ? sar(comparePrice!) : <>{comparePrice}<small> ر.س</small></>}</span>}
          <span className={s.price}>
            {english ? sar(price) : <>{price}<small>ر.س</small></>}
          </span>
          {typeof product.quantity === "number" && (
            <span className={`${s.stock} ${product.quantity <= 0 ? s.stockOut : ""}`}>
              {product.quantity > 0 ? (english ? `In stock: ${formatNumber(product.quantity, "en")}` : `المتوفر: ${formatNumber(product.quantity, "ar")}`) : stockMessage}
            </span>
          )}
        </span>
      </Link>

      {onToggleFavorite && (
        <button
          type="button"
          className={`${s.fav} ${isFavorite ? s.favOn : ""}`}
          aria-label={english ? (isFavorite ? "Remove from favourites" : "Add to favourites") : isFavorite ? "إزالة من المفضلة" : "إضافة للمفضلة"}
          aria-pressed={Boolean(isFavorite)}
          onClick={() => onToggleFavorite(product.id)}
        >
          <Heart size={18} strokeWidth={1.8} fill={isFavorite ? "currentColor" : "none"} />
        </button>
      )}
      {!demo && <button type="button" className={`${s.quickAdd} ${added ? s.quickAdded : ""}`}
        disabled={soldOut || userLoading || adding} aria-busy={adding}
        aria-label={english ? (soldOut ? `Unavailable: ${productName}` : `Add ${productName} to cart`) : soldOut ? `غير متاح: ${productName}` : `إضافة ${productName} إلى السلة`}
        title={english ? (soldOut ? "Product unavailable" : "Add to cart") : soldOut ? "نفدت الكمية أو المنتج غير متاح" : "إضافة إلى السلة"} onClick={quickAdd}>
        <span className={s.quickFace}>
          {added ? <Check size={15} aria-hidden="true" /> : <ShoppingCart size={15} aria-hidden="true" />}
          <span>{english ? (soldOut ? "Sold out" : adding ? "…" : added ? "Added" : "Add") : soldOut ? "نفد" : adding ? "…" : added ? "تم" : "أضف"}</span>
        </span>
      </button>}
      </div>
      <span role="status" className={message ? s.quickMessage : s.quickLive}>{message || (added ? (english ? "Added to cart" : "تمت الإضافة إلى السلة") : "")}</span>
    </div>
  );
}
