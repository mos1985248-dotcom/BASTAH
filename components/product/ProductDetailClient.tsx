// components/product/ProductDetailClient.tsx
"use client";
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useParams } from "next/navigation";
import { AlertTriangle, UserRound, ShoppingBag } from "lucide-react";
import { api, ApiError } from "@/lib/api-client";
import { useProductPurchase } from "@/hooks/useProductPurchase";
import { t } from "@/theme";
import { DEMO_STALL_NOTICE_AR, isDemoStall } from "@/lib/demo-stalls";
import { uiVars } from "@/components/ui/vars";
import SiteShell from "@/components/layout/SiteShell";
import AddressSelector from "@/components/shared/AddressSelector";
import ProductGallery from "./ProductGallery";
import ProductInfo from "./ProductInfo";
import ProductPurchasePanel from "./ProductPurchasePanel";
import ProductStoreCard from "./ProductStoreCard";
import ProductDescription from "./ProductDescription";
import ProductPolicyCards from "./ProductPolicyCards";
import ProductReviewsSection from "./ProductReviewsSection";
import RelatedProducts from "./RelatedProducts";
import StickyBuyBar from "./StickyBuyBar";
const GuestCheckoutForm = dynamic(() => import("./GuestCheckoutForm"), { ssr: false });
const GuestCheckoutDialog = dynamic(() => import("./GuestCheckoutDialog"), { ssr: false });
import { ProductError, ProductLoading } from "./ProductStates";
import type { ProductDetail } from "./types";
import s from "./product.module.css";

export default function ProductDetailClient({ initialProduct = null }: { initialProduct?: ProductDetail | null }) {
  const { id } = useParams<{ id: string }>();
  const [product, setProduct] = useState<ProductDetail | null>(initialProduct);
  const [loading, setLoading] = useState(!initialProduct);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { product } = await api.get<{ product: ProductDetail }>(
          `/api/products/${id}${typeof window !== "undefined" ? window.location.search : ""}`,
        );
        if (active) { setProduct(product); setError(""); }
      } catch (err) {
        if (active) {
          // An authoritative rejection must hide the initial public snapshot.
          setProduct(null);
          setError(err instanceof ApiError ? err.message : "تعذّر تحميل المنتج");
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [id]);

  const purchase = useProductPurchase(product, id);
  const [guestOpen, setGuestOpen] = useState(false);
  const [choiceOpen, setChoiceOpen] = useState(false);
  const guestEnabled = process.env.NEXT_PUBLIC_GUEST_CHECKOUT_ENABLED === "true";
  const buyNow = () => {
    if (purchase.userLoading || purchase.maxQty < 1) return;
    if (guestEnabled && !purchase.user) { setChoiceOpen(true); return; }
    void purchase.handleBuyNow();
  };

  if (loading) return <SiteShell><ProductLoading /></SiteShell>;
  if (error || !product) return <SiteShell><ProductError message={error} /></SiteShell>;

  const demo = isDemoStall(product.store.slug, product.store.isDemo);
  return (
    <SiteShell>
      <div style={{ background: t.colors.heritage.sand }}>
        <main data-product-detail className={s.page} style={{ ...uiVars, maxWidth: t.layout.containerMaxWidth }}>
          <nav aria-label="مسار التصفح">
            <ol className={s.crumbs}>
              <li><a href="/">الرئيسية</a></li>
              <li className={s.sep} aria-hidden="true">›</li>
              <li><a href="/marketplace">السوق</a></li>
              {product.category && (
                <>
                  <li className={s.sep} aria-hidden="true">›</li>
                  <li><a href={`/marketplace?category=${encodeURIComponent(product.category.slug)}`}>{product.category.nameAr}</a></li>
                </>
              )}
              <li className={s.sep} aria-hidden="true">›</li>
              <li className={s.current} aria-current="page">{product.nameAr}</li>
            </ol>
          </nav>

          {product.subscriptionWarning && (
            <div className={s.warning} role="status">
              <AlertTriangle size={18} strokeWidth={1.8} aria-hidden="true" />
              <span>{product.subscriptionWarning}</span>
            </div>
          )}

          <div className={s.grid}>
            <div className={s.galleryCol}>
              <ProductGallery
                images={product.productImages}
                mainImage={product.mainImage}
                videoUrl={product.videoUrl}
                nameAr={product.nameAr}
                isFeatured={product.isFeatured}
              />
            </div>

            <div className={s.infoCol}>
              <ProductInfo product={product} isFavorite={purchase.isFavorite} onToggleFavorite={purchase.toggleFavorite} />
              {demo ? <p role="status" className={s.warning}>{DEMO_STALL_NOTICE_AR}</p> : <ProductPurchasePanel
                product={product}
                selectedVariant={purchase.selectedVariant}
                onSelectVariant={purchase.setSelectedVariantId}
                qty={purchase.qty}
                onQtyChange={purchase.setQty}
                maxQty={purchase.maxQty}
                effectivePrice={purchase.effectivePrice}
                onAddToCart={purchase.handleAddToCart}
                onBuyNow={buyNow}
                addingToCart={purchase.addingToCart}
                addedToCart={purchase.addedToCart}
                checkingOut={purchase.checkingOut}
                error={purchase.checkoutError}
                showGuestCheckout={guestEnabled && !purchase.userLoading && !purchase.user}
                onGuestCheckout={() => { if (!purchase.userLoading && !purchase.user && guestEnabled && purchase.maxQty > 0) setGuestOpen(true); }}
                showDisabledGuestCheckout={!guestEnabled && !purchase.userLoading && !purchase.user}
              />}
              <ProductStoreCard store={product.store} redirectPath={`/products/${id}`} />
            </div>
          </div>

          <div className={s.lower}>
            <ProductDescription product={product} />
            <ProductPolicyCards product={product} />
            {!demo && (!guestEnabled || purchase.user || purchase.userLoading) && <div>
              <AddressSelector
                hasUser={!!purchase.user}
                userLoading={purchase.userLoading}
                addresses={purchase.addresses}
                selectedAddressId={purchase.selectedAddressId}
                onSelect={purchase.setSelectedAddressId}
                showForm={purchase.showAddressForm}
                onShowForm={() => purchase.setShowAddressForm(true)}
                form={purchase.addrForm}
                onFormChange={(k, v) => purchase.setAddrForm((p) => ({ ...p, [k]: v }))}
                onSave={purchase.handleAddAddress}
              />
            </div>}
            <ProductReviewsSection product={product} />
            <RelatedProducts product={product} />
          </div>
        </main>
      </div>

      {!demo && guestEnabled && choiceOpen && !purchase.user && (
        <GuestCheckoutDialog label="اختر طريقة الشراء" onClose={() => setChoiceOpen(false)}>
          <section className={s.checkoutChoice} dir="rtl">
            <h2>كيف ترغب في إتمام الشراء؟</h2>
            <p>اختر الطريقة الأنسب لك.</p>
            <a className={s.choicePrimary} href={`/login?redirect=${encodeURIComponent(`/products/${id}`)}`}>
              <UserRound size={20} aria-hidden="true" />
              <span>تسجيل الدخول<small>لديك حساب؟ تابع باستخدام حسابك.</small></span>
            </a>
            <button type="button" className={s.choiceSecondary} onClick={() => { setChoiceOpen(false); setGuestOpen(true); }}>
              <ShoppingBag size={20} aria-hidden="true" />
              <span>الشراء كزائر<small>تابع دون إنشاء حساب.</small></span>
            </button>
          </section>
        </GuestCheckoutDialog>
      )}
      {!demo && guestEnabled && guestOpen && !purchase.user && (
        <GuestCheckoutDialog onClose={() => setGuestOpen(false)}>
          <GuestCheckoutForm key={`${id}-${purchase.selectedVariantId}-${purchase.qty}`} storeId={product.store.id}
            items={[{ productId: id, variantId: purchase.selectedVariant?.id, quantity: purchase.qty, name: purchase.selectedVariant ? `${product.nameAr} — ${purchase.selectedVariant.nameAr}` : product.nameAr, image: purchase.selectedVariant?.image ?? product.mainImage ?? product.productImages[0]?.thumbnailUrl ?? null, maxQuantity: purchase.maxQty }]}
            redirectPath={`/products/${id}`} />
        </GuestCheckoutDialog>
      )}
      {!demo && <StickyBuyBar
        qty={purchase.qty}
        price={purchase.effectivePrice}
        disabled={purchase.checkingOut || purchase.maxQty === 0}
        checkingOut={purchase.checkingOut}
        onBuyNow={buyNow}
        onAddToCart={purchase.handleAddToCart}
        addingToCart={purchase.addingToCart}
        addedToCart={purchase.addedToCart}
        error={purchase.checkoutError}
      />}
    </SiteShell>
  );
}
