// app/checkout/page.tsx
"use client";
import { useEffect, useMemo, useRef, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { invalidateNavCounts } from "@/lib/nav-counts";
import { api, ApiError } from "@/lib/api-client";
import { useCurrentUser } from "@/app/providers";
import { useCheckoutCoupon } from "@/hooks/useCheckoutCoupon";
import CheckoutCouponField from "@/components/checkout/CheckoutCouponField";
import { useAddressBook } from "@/hooks/useAddressBook";
import { t } from "@/theme";
import { uiVars } from "@/components/ui/vars";
import SiteShell from "@/components/layout/SiteShell";
import AddressSelector from "@/components/shared/AddressSelector";
import OrderSummary from "@/components/checkout/OrderSummary";
import PaymentMethodSelect from "@/components/checkout/PaymentMethodSelect";
import CheckoutStepper from "@/components/checkout/CheckoutStepper";
import CheckoutConfirmPanel from "@/components/checkout/CheckoutConfirmPanel";
import TrustSidebar from "@/components/checkout/TrustSidebar";
import { CartItemData } from "@/components/cart/types";
import { CheckoutPreview } from "@/components/checkout/OrderPricingSummary";
import { CheckoutEmpty, CheckoutLoading, CheckoutLogin, NoStore } from "@/components/checkout/CheckoutStates";
import c from "@/components/checkout/checkout.module.css";
import e from "@/app/en/english.module.css";
import { displayName, displayCity, sar } from "@/lib/i18n/catalog-en";
import { displayStoreName } from "@/lib/i18n/store-name-en";

export default function CheckoutContent({english=false}:{english?:boolean}={}) {
  const params = useSearchParams();
  const storeId = params.get("store");
  const directProduct = params.get("product");
  const directVariant = params.get("variant");
  const directQty = params.get("qty") ?? "1";
  const { user, loading: userLoading } = useCurrentUser();
  const addressBook = useAddressBook(!!user, english);

  const [couponsAvailable, setCouponsAvailable] = useState(false);
  const [items, setItems] = useState<CartItemData[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("CREDIT_CARD");
  const [fulfillmentMethod, setFulfillmentMethod] = useState<"SHIPPING" | "PICKUP">("SHIPPING");
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [placing, setPlacing] = useState(false);
  const submitting=useRef(false);
  const [placeError, setPlaceError] = useState("");

  const [preview, setPreview] = useState<CheckoutPreview | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  const orderItems = useMemo(() => items.map(({ product, quantity, variantId }) => ({
    productId: product.id,
    quantity,
    variantId: variantId ?? undefined,
  })), [items]);

  const coupon = useCheckoutCoupon(storeId, orderItems, couponsAvailable);
  const couponCode = coupon.quote?.couponCode;
  const [previewError, setPreviewError] = useState("");

  const bankTransferAvailable = items[0]?.product.store.subscription?.bankTransferEnabled ?? false;
  const pickupAvailable = items[0]?.product.store.pickupEnabled ?? false;
  const isPickup = fulfillmentMethod === "PICKUP";

  useEffect(() => {
    if (!user || !storeId) return;
    let active = true;
    setLoading(true); setLoadError(false); setItems([]);
    const query = new URLSearchParams({ storeId, productId: directProduct ?? "", quantity: directQty });
    if (directVariant) query.set("variantId", directVariant);
    api.get<{ items: CartItemData[]; couponStores: string[] }>(directProduct ? "/api/checkout/item?" + query.toString() : "/api/cart")
      .then(d => { if (active) { setItems(d.items.filter(i => i.product.store.id === storeId)); setCouponsAvailable(d.couponStores.includes(storeId)); } })
      .catch(() => { if (active) setLoadError(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [user, storeId, directProduct, directVariant, directQty]);

  // ⚠️ معاينة سعرية حقيقية من الـbackend (نفس دوال /api/checkout بالضبط) —
  // تتحدّث تلقائياً عند تغيير العنوان أو طريقة الدفع، بدون أي رقم تقريبي
  useEffect(() => {
    setPreview(null);
    setPreviewError("");
    if (!storeId || !orderItems.length || (!isPickup && !addressBook.selectedAddressId)) {
      setPreviewLoading(false);
      return;
    }
    let current = true;
    setPreviewLoading(true);
    api.post<CheckoutPreview>("/api/checkout/preview", {
      storeId, items: orderItems, couponCode,
      addressId: isPickup ? undefined : addressBook.selectedAddressId,
      paymentMethod, fulfillmentMethod,
    }).then(value => { if (current) setPreview(value); })
      .catch(error => { if (current) setPreviewError(error instanceof Error ? error.message : "تعذّر حساب تكلفة الطلب."); })
      .finally(() => { if (current) setPreviewLoading(false); });
    return () => { current = false; };
  }, [storeId, orderItems, couponCode, addressBook.selectedAddressId, paymentMethod, fulfillmentMethod, isPickup]);

  const handleConfirm = async () => {
    if (submitting.current || !storeId || items.length === 0) return;
    if (!isPickup && !addressBook.selectedAddressId) {
      setPlaceError("اختر عنوان شحن أولاً");
      return;
    }
    if (!preview || previewLoading || previewError) { setPlaceError(previewError || "انتظر حساب تكلفة الطلب أولاً"); return; }
    if (!agreedToTerms) {
      setPlaceError("يجب الموافقة على الشروط والأحكام وسياسة الخصوصية أولاً");
      return;
    }
    if (coupon.busy || (coupon.savedCode && (!couponCode || previewLoading ||
      preview?.discountAmount !== coupon.quote?.discountAmount))) {
      setPlaceError("انتظري معاينة سعر الكوبون أو أزيليه قبل إتمام الطلب.");
      return;
    }
    submitting.current=true;
    setPlacing(true);
    setPlaceError("");
    try {
      const result = await api.post<{ orderId: string; paymentUrl: string | null; cartCleanupHandled?: boolean }>("/api/checkout", {
        storeId,
        items: orderItems,
        couponCode,
        addressId: isPickup ? undefined : addressBook.selectedAddressId,
        paymentMethod,
        fulfillmentMethod,
        cartCheckout: !directProduct,
        locale:english?"en":"ar",
      });
      // الطلب أُنشئ فعلياً في هذه اللحظة — نُفرّغ هذه العناصر من السلة
      if (!directProduct && !result.cartCleanupHandled) await Promise.all(items.map(({ product, variantId }) => {
        const query = variantId ? `?variantId=${encodeURIComponent(variantId)}` : "";
        return api.delete(`/api/cart/${product.id}${query}`).catch(() => {});
      }));
      coupon.clear();
      if(!directProduct)invalidateNavCounts();
      window.location.href = result.paymentUrl ?? `${english?"/en":""}/orders/${result.orderId}`;
    } catch (err) {
      setPlaceError(err instanceof ApiError ? err.message : "تعذّر إتمام الطلب");
    } finally {
      submitting.current=false;
      setPlacing(false);
    }
  };


  if (english) {
    const wrap=(content:React.ReactNode)=><div className={e.wrap}><section className={e.section}>{content}</section></div>;
    if (!storeId) return wrap(<p>Select a stall from <a href="/en/cart">your cart</a> first.</p>);
    if (userLoading||loading&&user) return wrap(<p role="status">Loading checkout…</p>);
    if (!user) return wrap(<a className={e.cta} href={"/en/login?redirect="+encodeURIComponent("/en/checkout?"+params.toString())}>Sign in to continue</a>);
    if (loadError||!items.length) return wrap(<p>Items are unavailable. <a href="/en/cart">Return to your cart</a></p>);
    const methods=[["CREDIT_CARD","Credit card / Mada"],["STCPAY","STC Pay"],["APPLE_PAY","Apple Pay"],["CASH_ON_DELIVERY","Cash on delivery"],...(bankTransferAvailable?[["BANK_TRANSFER","Bank transfer"]]:[])];
    const fields=[["name","Full name"],["phone","Saudi mobile (+9665XXXXXXXX)"],["city","City"],["region","Region"],["address","Full delivery address"]] as const;
    return wrap(<><h1>Checkout</h1><div className={e.detailGrid}><div className={e.purchase}>
      <section className={e.card}><h2>Payment and delivery</h2><fieldset disabled={placing}><legend>Payment method</legend>{methods.map(([value,label])=><label className={e.choice} key={value}><input type="radio" name="paymentMethod" checked={paymentMethod===value} onChange={()=>{setPreview(null);setPaymentMethod(value);if(value!=="BANK_TRANSFER")setFulfillmentMethod("SHIPPING")}}/>{label}</label>)}
      {paymentMethod==="BANK_TRANSFER"&&pickupAvailable&&<label>Fulfilment<select value={fulfillmentMethod} onChange={event=>{setPreview(null);setFulfillmentMethod(event.target.value==="PICKUP"?"PICKUP":"SHIPPING")}}><option value="SHIPPING">Delivery to address</option><option value="PICKUP">Pickup from stall</option></select></label>}</fieldset>
      {isPickup?<p>Pickup location details are shown after confirmation.</p>:<><h2>Delivery address</h2>{addressBook.addresses.length>0&&!addressBook.showAddressForm?<>{addressBook.addresses.map(a=><label key={a.id} className={e.choice}><input type="radio" name="address" checked={addressBook.selectedAddressId===a.id} disabled={placing} onChange={()=>{setPreview(null);addressBook.setSelectedAddressId(a.id)}}/><span><bdi>{a.name}</bdi> · <bdi>{displayCity(a.city)}</bdi> · <bdi>{a.address}</bdi></span></label>)}<button disabled={placing} type="button" onClick={()=>addressBook.setShowAddressForm(true)}>Add another address</button></>:<fieldset disabled={placing}>{fields.map(([key,label])=><label key={key}>{label}<input type={key==="phone"?"tel":"text"} autoComplete={{name:"name",phone:"tel",city:"address-level2",region:"address-level1",address:"street-address"}[key]} value={addressBook.addrForm[key]} onChange={event=>addressBook.setAddrForm(previous=>({...previous,[key]:event.target.value}))}/></label>)}<button type="button" onClick={()=>void addressBook.handleAddAddress()}>Save address</button>{addressBook.error&&<p role="alert">Unable to save address. Check all fields and Saudi mobile format.</p>}</fieldset>}</>}
      </section>
      {(couponsAvailable||coupon.savedCode)&&<section className={e.card}><CheckoutCouponField english coupon={coupon} disabled={placing}/></section>}
      <section className={e.card}><h2>Confirm order</h2><label className={e.choice}><input type="checkbox" checked={agreedToTerms} disabled={placing} onChange={event=>setAgreedToTerms(event.target.checked)}/><span>I agree to the <a href="/en/terms" target="_blank" rel="noopener noreferrer">terms and conditions</a> and <a href="/en/privacy" target="_blank" rel="noopener noreferrer">privacy policy</a>.</span></label>
      {placeError&&<p role="alert">Unable to confirm. Check the address, pricing and coupon, or contact support before retrying.</p>}
      <button type="button" disabled={placing||!agreedToTerms||!preview||previewLoading||!!previewError||coupon.busy||Boolean(coupon.savedCode&&!couponCode)} onClick={()=>void handleConfirm()}>{placing?"Placing order…":paymentMethod==="BANK_TRANSFER"?"Place order and view bank details":paymentMethod==="CASH_ON_DELIVERY"?"Confirm order":"Continue to secure payment"}</button></section></div>
      <aside className={e.card}><h2>Order summary</h2><p><bdi>{displayStoreName(items[0].product.store)}</bdi></p>{items.map(i=><p key={i.id}><bdi>{displayName(i.product)}</bdi>{i.variant&&<> — <bdi>{displayName(i.variant)}</bdi></>} × {i.quantity}</p>)}
      {previewLoading?<p role="status">Calculating order total…</p>:previewError?<p role="alert">Unable to calculate the order total. Check delivery coverage, address and payment method.</p>:preview?<dl>{[["Items",preview.subtotal],["Shipping",preview.shippingCost],["Cash-on-delivery fee",preview.codFee],["Discount",-preview.discountAmount],["Tax",preview.taxAmount],["Total",preview.total]].map(([label,value])=><div className={e.priceRow} key={String(label)}><dt>{label}</dt><dd>{sar(Number(value))}</dd></div>)}</dl>:<p>Select a delivery address and payment method to calculate the final amount.</p>}
      <p className={e.note}>Available payment methods depend on the stall and your delivery address.</p></aside>
    </div></>);
  }

  const shell = (children: React.ReactNode) => (
    <SiteShell>
      <div style={{ background: t.colors.heritage.sand }}>{children}</div>
    </SiteShell>
  );

  if (!storeId) return shell(<NoStore />);
  if (userLoading) return shell(<CheckoutLoading />);
  if (!user) return shell(<CheckoutLogin storeId={storeId} redirect={"/checkout?" + params.toString()} />);
  if (loading) return shell(<CheckoutLoading />);
  if (loadError || items.length === 0) return shell(<CheckoutEmpty loadError={loadError} />);

  return (
    <SiteShell>
      <div style={{ background: t.colors.heritage.sand }}>
        <CheckoutStepper current="payment" />
        <main data-checkout-payment className={c.page} style={{ ...uiVars, maxWidth: 1160 }}>
          <h1 className={c.title} style={{ fontFamily: t.typography.fontFamily.display }}>إتمام الدفع</h1>

          <div className={c.grid}>
            {/* العمود الرئيسي (يمين بالـRTL): العنوان + طريقة الدفع + التأكيد */}
            <div className={c.main}>
              {isPickup ? (
                <p className={c.note}>
                  اخترت الاستلام الشخصي من موقع التاجر — ستظهر بيانات الموقع الدقيقة في صفحة طلبك بعد التأكيد، ولا تحتاج إلى عنوان شحن.
                </p>
              ) : (
                <AddressSelector
                  hasUser={!!user}
                  userLoading={userLoading}
                  addresses={addressBook.addresses}
                  selectedAddressId={addressBook.selectedAddressId}
                  onSelect={addressBook.setSelectedAddressId}
                  showForm={addressBook.showAddressForm}
                  onShowForm={() => addressBook.setShowAddressForm(true)}
                  form={addressBook.addrForm}
                  onFormChange={(k, v) => addressBook.setAddrForm((p) => ({ ...p, [k]: v }))}
                  onSave={addressBook.handleAddAddress}
                />
              )}
              <PaymentMethodSelect
                value={paymentMethod}
                onChange={setPaymentMethod}
                bankTransferAvailable={bankTransferAvailable}
                pickupAvailable={pickupAvailable}
                fulfillmentMethod={fulfillmentMethod}
                onFulfillmentChange={setFulfillmentMethod}
              />
              {(couponsAvailable || coupon.savedCode) && <CheckoutCouponField coupon={coupon} disabled={placing} />}
              {previewError && <p className={c.previewNotice} role="alert">{previewError}</p>}
              <CheckoutConfirmPanel
                agreedToTerms={agreedToTerms}
                onAgreeChange={setAgreedToTerms}
                placing={placing}
                placeError={placeError}
                paymentMethod={paymentMethod}
                onConfirm={handleConfirm}
              />
            </div>

            {/* العمود الجانبي: ملخص الطلب + الثقة والدعم */}
            <div className={c.side}>
              <div className={c.sideSummary}>
                <OrderSummary items={items} storeName={items[0].product.store.nameAr} preview={preview} previewLoading={previewLoading} />
              </div>
              <div className={c.sideTrust}>
                <TrustSidebar whatsapp={items[0].product.store.whatsapp} />
              </div>
            </div>
          </div>
        </main>
      </div>
    </SiteShell>
  );
}
