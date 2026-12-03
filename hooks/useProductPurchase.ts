// hooks/useProductPurchase.ts
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { displayStoreName } from "@/lib/i18n/store-name-en";
import { useRouter } from "next/navigation";
import { invalidateNavCounts } from "@/lib/nav-counts";
import { api, ApiError } from "@/lib/api-client";
import { useCurrentUser } from "@/app/providers";
import { addGuestCartLine, guestCartEnabled } from "@/lib/guest-cart";
import { useAddressBook } from "@/hooks/useAddressBook";
import { ProductDetail } from "@/components/product/types";

export function useProductPurchase(product: ProductDetail | null, id: string, english = false) {
  const router=useRouter();
  const prefix=english?"/en":"";
  const adding=useRef(false);
  const { user, loading: userLoading } = useCurrentUser();

  const [qty, setQty] = useState(1);
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null);
  const [isFavorite, setIsFavorite] = useState(false);

  useEffect(() => {
    if (!user) return;
    api
      .get<{ items: { product: { id: string } }[] }>("/api/wishlist")
      .then((d) => setIsFavorite(d.items.some((i) => i.product.id === id)))
      .catch(() => {});
  }, [user, id]);

  useEffect(() => {
    if (product && product.variants.length > 0) {
      const firstInStock = product.variants.find((v) => v.quantity > 0) ?? product.variants[0];
      setSelectedVariantId(firstInStock.id);
    }
  }, [product]);

  const toggleFavorite = async () => {
    if (!user) {
      window.location.href = `${prefix}/login?redirect=${encodeURIComponent(`${prefix}/products/${id}`)}`;
      return;
    }
    if (isFavorite) {
      setIsFavorite(false);
      await api.delete(`/api/wishlist/${id}`).catch(() => setIsFavorite(true));
    } else {
      setIsFavorite(true);
      await api.post("/api/wishlist", { productId: id }).catch(() => setIsFavorite(false));
    }
  };

  const {
    addresses, selectedAddressId, setSelectedAddressId,
    showAddressForm, setShowAddressForm, addrForm, setAddrForm, handleAddAddress,
  } = useAddressBook(!!user);

  const [checkingOut, setCheckingOut] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");
  const [addingToCart, setAddingToCart] = useState(false);
  const [addedToCart, setAddedToCart] = useState(false);

  const selectedVariant = useMemo(
    () => product?.variants.find((v) => v.id === selectedVariantId) ?? null,
    [product, selectedVariantId]
  );
  const effectivePrice = selectedVariant?.price ?? product?.price ?? 0;
  const maxQty = product?.variants.length ? selectedVariant?.quantity ?? 0 : product?.quantity ?? 0;

  useEffect(() => {
    // إعادة ضبط الكمية عند تغيير المتغيّر حتى لا تتجاوز مخزونه
    setQty((q) => Math.min(Math.max(1, q), Math.max(1, maxQty)));
  }, [selectedVariantId, maxQty]);

  // ✅ السلة والدفع يستقبلان variantId فعلياً الآن (CartItem وcheckoutSchema
  // مُحدَّثان) — سعر/مخزون الـvariant المختار بصفحة المنتج هو نفسه الذي
  // يُحتسب بالطلب والدفع الفعلي، لا فرق بينهما.
  const handleAddToCart = async () => {
    if (userLoading || adding.current || checkingOut) return;
    if (english && (!product || !Number.isInteger(qty) || qty < 1 || qty > maxQty || qty > 99)) {
      setCheckoutError("The requested quantity is unavailable.");
      return;
    }
    if (!user && !guestCartEnabled) {
      window.location.href = `${prefix}/login?redirect=${encodeURIComponent(`${prefix}/products/${id}`)}`;
      return;
    }
    if (product && product.variants.length > 0 && !selectedVariant) {
      setCheckoutError(english?"Select a product option first.":"اختاري الخيار المطلوب أولاً");
      return;
    }
    adding.current=true;setCheckoutError("");setAddingToCart(true);
    try {
      if (!user) {
        if (!product || maxQty < 1) return;
        addGuestCartLine({
          productId: id, variantId: selectedVariant?.id, quantity: qty, maxQuantity: maxQty,
          storeId: product.store.id, storeName: english ? displayStoreName(product.store) : product.store.nameAr,
          name: (english ? product.nameEn || product.nameAr : product.nameAr) + (selectedVariant ? ` — ${english ? selectedVariant.nameEn || selectedVariant.nameAr : selectedVariant.nameAr}` : ""),
          nameAr: product.nameAr + (selectedVariant ? ` — ${selectedVariant.nameAr}` : ""),
          nameEn: (product.nameEn?.trim() || product.nameAr) + (selectedVariant ? ` — ${selectedVariant.nameEn?.trim() || selectedVariant.nameAr}` : ""),
          storeNameAr: product.store.nameAr, storeNameEn: displayStoreName(product.store),
          image: selectedVariant?.image ?? product.mainImage ?? product.productImages[0]?.thumbnailUrl ?? null,
        });
      } else {
        await api.post("/api/cart", { productId: id, quantity: qty, variantId: selectedVariant?.id });
        invalidateNavCounts();
      }
      setAddedToCart(true);
      setTimeout(() => setAddedToCart(false), 2500);
    } catch (err) {
      setCheckoutError(english ? "Unable to add this item. Check stock and try again." : err instanceof ApiError ? err.message : "تعذّرت إضافة المنتج للسلة");
    } finally {
      adding.current=false;setAddingToCart(false);
    }
  };

  const handleBuyNow = async () => {
    if (!product || userLoading || adding.current || checkingOut) return;
    if (!user) {
      window.location.href = `${prefix}/login?redirect=${encodeURIComponent(`${prefix}/products/${id}`)}`;
      return;
    }
    if (product && product.variants.length > 0 && !selectedVariant) {
      setCheckoutError(english?"Select a product option first.":"اختاري الخيار المطلوب أولاً");
      return;
    }
    if (qty < 1 || qty > maxQty || qty > 99) {
      setCheckoutError(english?"The requested quantity is unavailable.":"الكمية المطلوبة غير متاحة"); return;
    }
    setCheckingOut(true);
    setCheckoutError("");
    const query = new URLSearchParams({ store: product.store.id, product: product.id, qty: String(qty) });
    if (selectedVariant) query.set("variant", selectedVariant.id);
    router.push(prefix+"/checkout?" + query.toString());
  };

  return {
    user, userLoading,
    qty, setQty, selectedVariantId, setSelectedVariantId, selectedVariant, effectivePrice, maxQty,
    isFavorite, toggleFavorite,
    addresses, selectedAddressId, setSelectedAddressId, showAddressForm, setShowAddressForm, addrForm, setAddrForm, handleAddAddress,
    checkingOut, checkoutError, addingToCart, addedToCart,
    handleAddToCart, handleBuyNow,
  };
}
