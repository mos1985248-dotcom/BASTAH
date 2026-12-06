"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { ShoppingBag, UserRound } from "lucide-react";
import { api } from "@/lib/api-client";
import { useProductPurchase } from "@/hooks/useProductPurchase";
import type { ProductDetail, ProductStore } from "@/components/product/types";
import { displayName } from "@/lib/i18n/catalog-en";
import { DEMO_STALL_NOTICE_EN, isDemoStall } from "@/lib/demo-stalls";
import ProductInfo from "@/components/product/ProductInfo";
import ProductStoreCard from "@/components/product/ProductStoreCard";
import ProductPolicyCards from "@/components/product/ProductPolicyCards";
import ProductTicketPrice from "@/components/product/ProductTicketPrice";
import StickyBuyBar from "@/components/product/StickyBuyBar";
import ticket from "@/components/product/buy.module.css";
import s from "@/app/en/english.module.css";

const GuestCheckoutDialog = dynamic(() => import("@/components/product/GuestCheckoutDialog"), { ssr: false });
const GuestCheckoutForm = dynamic(() => import("@/components/product/GuestCheckoutForm"), { ssr: false });

type Snapshot = Pick<ProductDetail, "nameAr" | "nameEn" | "descAr" | "isHandmade" | "totalSold" | "totalReviews" | "avgRating"> & {
  descEn?: string | null;
  store: Pick<ProductStore, "slug" | "nameAr" | "nameEn" | "isVerified" | "isDemo">;
};

export default function EnglishPurchase({ id, snapshot }: { id: string; snapshot: Snapshot }) {
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [dialog, setDialog] = useState<"choice" | "guest" | null>(null);
  const path = "/en/products/" + encodeURIComponent(id);
  useEffect(() => {
    let active = true;
    setError(false);
    api.get<{ product: ProductDetail }>("/api/products/" + encodeURIComponent(id) + window.location.search)
      .then(({ product }) => { if (active) setProduct(product); })
      .catch(() => { if (active) { setProduct(null); setError(true); } });
    return () => { active = false; };
  }, [id, retry]);
  const p = useProductPurchase(product, id, true);
  const guestEnabled = process.env.NEXT_PUBLIC_GUEST_CHECKOUT_ENABLED === "true";
  const stall = (product ?? snapshot).store;
  const demo = isDemoStall(stall.slug, stall.isDemo);
  const disabled = demo || !product || p.userLoading || p.maxQty < 1 || p.qty > p.maxQty || p.qty > 99 || p.addingToCart || p.checkingOut;
  const buy = () => {
    if (disabled) return;
    if (!p.user && guestEnabled) setDialog("choice");
    else void p.handleBuyNow();
  };
  return (
    <article className={s.card}>
      <ProductInfo product={product ?? snapshot} english isFavorite={p.isFavorite} onToggleFavorite={!p.userLoading ? p.toggleFavorite : undefined} />
      {demo && <p role="status">{DEMO_STALL_NOTICE_EN}</p>}
      {!demo && (error ? <div role="alert"><p>We couldn’t load current availability.</p><button type="button" onClick={() => setRetry(n => n + 1)}>Try again</button></div> :
       !product ? <p role="status">Checking availability…</p> : <>
        <div className={s.purchase} data-munira-clear>
          <ProductTicketPrice price={p.effectivePrice} comparePrice={product.comparePrice} english />
          {product.variants.length > 0 && <label>Product option
            <select value={p.selectedVariantId ?? ""} onChange={event => p.setSelectedVariantId(event.target.value)}>
              {product.variants.map(v => <option key={v.id} value={v.id} disabled={v.quantity < 1}>{displayName(v)}{v.quantity < 1 ? " (out of stock)" : ""}</option>)}
            </select>
          </label>}
          <p>{p.maxQty > 0 ? `${p.maxQty} in stock` : "Out of stock"}</p>
          <label>Quantity<input type="number" min={1} max={Math.max(1, Math.min(p.maxQty, 99))} value={p.qty} disabled={p.maxQty < 1}
            onChange={event => p.setQty(Math.max(1, Math.min(Math.trunc(Number(event.target.value)) || 1, p.maxQty, 99)))} /></label>
          <div className={s.actions}>
            <button type="button" className={ticket.honeyButton} disabled={disabled} onClick={() => void p.handleAddToCart()}>
              {p.addingToCart ? "Adding…" : p.addedToCart ? "Added to cart" : "Add to cart"}
            </button>
            <button type="button" disabled={disabled} onClick={buy}>Buy now</button>
            <a href="/en/cart">View cart</a>
          </div>
          {!p.userLoading && !p.user && guestEnabled && <div>
            <button type="button" disabled={disabled} onClick={() => setDialog("guest")}>Buy as a guest</button>
            <p className={s.note}>No account needed.</p>
          </div>}
          {p.checkoutError && <p role="alert">{p.checkoutError}</p>}
        </div>
        <ProductStoreCard store={product.store} redirectPath={path} english />
        <ProductPolicyCards product={product} english />
        <StickyBuyBar english qty={p.qty} price={p.effectivePrice} disabled={disabled} checkingOut={p.checkingOut}
          onBuyNow={buy} onAddToCart={p.handleAddToCart} addingToCart={p.addingToCart} addedToCart={p.addedToCart} error="" />
        {dialog === "choice" && !p.user && <GuestCheckoutDialog english label="Choose how to check out" onClose={() => setDialog(null)}>
          <section className={s.englishCheckoutChoice}>
            <h2>How would you like to check out?</h2>
            <a href={"/en/login?redirect=" + encodeURIComponent(path)}><UserRound size={20} aria-hidden="true" /> Sign in</a>
            <button type="button" onClick={() => setDialog("guest")}><ShoppingBag size={20} aria-hidden="true" /> Continue as a guest</button>
          </section>
        </GuestCheckoutDialog>}
        {dialog === "guest" && !p.user && <GuestCheckoutDialog key="guest" english onClose={() => setDialog(null)}>
          <GuestCheckoutForm english key={id + ":" + p.selectedVariantId + ":" + p.qty} storeId={product.store.id}
            items={[{ productId: id, variantId: p.selectedVariant?.id, quantity: p.qty,
              name: displayName(product) + (p.selectedVariant ? " — " + displayName(p.selectedVariant) : ""),
              image: p.selectedVariant?.image ?? product.mainImage ?? product.productImages[0]?.thumbnailUrl,
              maxQuantity: p.maxQty }]} redirectPath={path} />
        </GuestCheckoutDialog>}
       </>)}
      <p><a href="/en/shipping-policy">Shipping and delivery</a> · <a href="/en/returns-policy">Returns and cancellations</a></p>
    </article>
  );
}
