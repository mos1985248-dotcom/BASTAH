"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Info } from "lucide-react";
import type { GuestDeliveryPreview } from "@/lib/guest-delivery-preview";
import { checkoutCityName } from "@/lib/i18n/catalog-en";
import { api, ApiError } from "@/lib/api-client";
import s from "./guest-checkout.module.css";
import GuestProductSummary, { type GuestProductLine } from "./GuestProductSummary";

type Quote = { subtotal: number; shippingCost: number; codFee: number; taxAmount: number; total: number };
type Order = { orderId: string; orderNumber: string; total: number; paymentMethod?: string };

const fields = [
  { key: "name", label: "الاسم الكامل", placeholder: "أدخل اسمك الكامل", autoComplete: "name", maxLength: 100 },
  { key: "phone", label: "الجوال السعودي", placeholder: "05XXXXXXXX", autoComplete: "tel", maxLength: 30 },
  { key: "city", label: "المدينة", placeholder: "مثال: حائل", autoComplete: "address-level2", maxLength: 100 },
  { key: "region", label: "المنطقة", placeholder: "مثال: منطقة حائل", autoComplete: "address-level1", maxLength: 100 },
  { key: "address", label: "عنوان التوصيل", placeholder: "الحي، الشارع، رقم المبنى", autoComplete: "street-address", maxLength: 300 },
] as const;

export default function GuestCheckoutForm({ storeId, items, redirectPath, onComplete, english = false }: {
  storeId: string;
  items: GuestProductLine[];
  redirectPath: string;
  onComplete?: () => void;
  english?: boolean;
}) {
  const tr = (ar: string, en: string) => english ? en : ar;
  const fieldLabels = {name:["Full name","Enter your full name"],phone:["Saudi mobile number","05XXXXXXXX"],city:["City","Enter city as used for Saudi delivery"],region:["Region","Enter region"],address:["Delivery address","District, street, building number"]} as const;
  const [form, setForm] = useState({ name: "", phone: "", city: "", region: "", address: "" });
  const [delivery, setDelivery] = useState<GuestDeliveryPreview | null>(null);
  const [checkingDelivery, setCheckingDelivery] = useState(false);
  const [deliveryError, setDeliveryError] = useState("");
  const deliveryLock = useRef(false);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [order, setOrder] = useState<Order | null>(null);
  const [busy, setBusy] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"CASH_ON_DELIVERY" | "BANK_TRANSFER" | "CREDIT_CARD">("CASH_ON_DELIVERY");
  const [bankAvailable, setBankAvailable] = useState(false);
  const [electronicAvailable, setElectronicAvailable] = useState(false);
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_GUEST_BANK_TRANSFER_ENABLED !== "true" && process.env.NEXT_PUBLIC_GUEST_MOYASAR_ENABLED !== "true") return;
    let active = true;
    api.get<{ bankTransfer: boolean; electronic: boolean }>("/api/guest-checkout/methods?storeId=" + encodeURIComponent(storeId)).then(data => { if (active) { setBankAvailable(data.bankTransfer); setElectronicAvailable(data.electronic); } }).catch(() => {});
    return () => { active = false; };
  }, [storeId]);
  const [uncertain, setUncertain] = useState(false);
  const [error, setError] = useState("");
  const inFlight = useRef(false);
  const requestId = useRef<string | null>(null);

  const attemptKey = "bastah:guest-attempt:" + storeId + ":" + items
    .map(({ productId, variantId, quantity }) => `${productId}:${variantId ?? ""}:${quantity}`).sort().join(",");
  const [recovering, setRecovering] = useState(true);

  useEffect(() => {
    let active = true;
    async function recover() {
      try {
        const attempt = sessionStorage.getItem(attemptKey);
        if (!attempt) return;
        requestId.current = attempt;
        const previous = await api.get<{ id: string; orderNumber: string; total: number; paymentMethod?: string }>(
          "/api/guest-checkout/status?attempt=" + encodeURIComponent(attempt),
        );
        if (!active) return;
        setOrder({ ...previous, orderId: previous.id });
        try { sessionStorage.removeItem(attemptKey); } catch { /* Storage may be unavailable. */ }
        onCompleteRef.current?.();
      } catch { /* The same attempt ID remains available for retries. */ }
      finally { if (active) setRecovering(false); }
    }
    void recover();
    return () => { active = false; };
  }, [attemptKey]);

  const onCompleteRef = useRef(onComplete);
  useEffect(() => { onCompleteRef.current = onComplete; }, [onComplete]);


  function updateField(key: keyof typeof form, value: string) {
    setForm(previous => ({ ...previous, [key]: value }));
    if (key === "city" || key === "region") {
      setDelivery(null);
      setDeliveryError("");
    }
    setQuote(null);
    setAcceptedTerms(false);
  }

  async function checkDelivery() {
    if (deliveryLock.current || inFlight.current || recovering || uncertain) return;
    const city = form.city.trim();
    const region = form.region.trim();
    if (city.length < 2 || (region && region.length < 2)) {
      setDeliveryError(tr("أدخل اسم المدينة، واكتب اسم المنطقة إن أضفتها.", "Enter a city name and a full region name if provided."));
      return;
    }
    deliveryLock.current = true;
    setCheckingDelivery(true);
    setDelivery(null);
    setDeliveryError("");
    try {
      setDelivery(await api.post<GuestDeliveryPreview>("/api/guest-checkout/delivery", {
        storeId,
        city: english ? checkoutCityName(city) : city,
        region: region ? (english ? checkoutCityName(region) : region) : undefined,
        items: items.map(({ productId, variantId, quantity }) => ({ productId, variantId, quantity })),
      }));
    } catch (cause) {
      setDeliveryError(cause instanceof ApiError && cause.status === 409
        ? tr("تغيّر توفر أحد المنتجات. راجع السلة ثم حاول مرة أخرى.", "Stock has changed. Review your cart and try again.")
        : tr("ما قدرنا نتحقق الآن. جرّب مرة ثانية أو احسب التكلفة بعد تعبئة البيانات.", "We couldn't check delivery now. Try again or calculate the total after entering your details."));
    } finally {
      deliveryLock.current = false;
      setCheckingDelivery(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current || deliveryLock.current || recovering) return;
    inFlight.current = true;
    setBusy(true);
    setError("");
    const payload = { ...form, ...(english ? { city: checkoutCityName(form.city), region: checkoutCityName(form.region) } : {}), storeId, items: items.map(({ productId, variantId, quantity }) => ({ productId, variantId, quantity })), paymentMethod };
    try {
      if (!quote) {
        setQuote(await api.post<Quote>("/api/guest-checkout/quote", payload));
        return;
      }
      if (!acceptedTerms) { setError(tr("وافق على الشروط وسياسة الخصوصية قبل تأكيد الطلب.","Accept the terms and privacy policy before confirming.")); return; }
      requestId.current ??= crypto.randomUUID();
      try { sessionStorage.setItem(attemptKey, requestId.current); } catch { /* Retry remains available in this view. */ }
      setOrder(await api.post<Order>("/api/guest-checkout/confirm", {
        ...payload, requestId: requestId.current, expected: quote, acceptedTerms: true,
      }));
      setUncertain(false);
      try { sessionStorage.removeItem(attemptKey); } catch { /* Storage may be unavailable. */ }
      onComplete?.();
    } catch (cause) {
      const rejected = cause instanceof ApiError && cause.status < 500;
      if (quote && rejected && !uncertain && cause.status === 409) setQuote(null);
      if (quote && !rejected) setUncertain(true);
      setError(english ? (rejected ? "The request could not be accepted. Review your details and delivery coverage." : "Unable to verify the result. Retry here without starting another order.") : rejected ? cause.message : "تعذّر التحقق من النتيجة. حاول مرة أخرى من هنا.");
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  if (order) return (
    <div className={s.form} dir={english?"ltr":undefined} role="status">
      <h2>{tr("تم استلام طلبك","Order received")}</h2>
      <div className={s.productList}>{items.map(item => <GuestProductSummary key={`${item.productId}:${item.variantId ?? ""}`} item={item} showStock={false} english={english} />)}</div>
      <p>{tr("رقم الطلب","Order number")} <bdi>{order.orderNumber}</bdi></p>
      <p>{tr("الإجمالي","Total")} {order.total.toFixed(2)} {english?"SAR":"ر.س"}</p>
      <a href={`${english?"/en":""}/guest-order?id=${encodeURIComponent(order.orderId)}`}>{order.paymentMethod === "BANK_TRANSFER" ? tr("عرض الحساب البنكي ورفع الإيصال","View bank details and upload receipt") : order.paymentMethod === "CREDIT_CARD" ? tr("الانتقال للدفع الإلكتروني","Continue to online payment") : tr("تابع طلبك","Track your order")}</a>
    </div>
  );

  return (
    <form className={s.form} dir={english?"ltr":undefined} onSubmit={submit}>
      <h2>{tr("الشراء كزائر","Guest checkout")}</h2>
      <div className={s.productList} aria-label={tr("المنتجات المختارة","Selected products")}>{items.map(item => <GuestProductSummary key={`${item.productId}:${item.variantId ?? ""}`} item={item} english={english} />)}</div>
      <a href={`${english?"/en":""}/login?redirect=${encodeURIComponent(redirectPath)}`}>{tr("لديك حساب؟ سجّل الدخول","Already have an account? Sign in")}</a>
      <p className={`${s.hint} ${s.guestNotice}`}><Info size={18} strokeWidth={1.7} aria-hidden="true" /><span>{tr("ما تحتاج حساب. يلزم رقم جوال سعودي لتأكيد الطلب.", "No account required. You need a Saudi mobile number to place an order.")}</span></p>
      <fieldset className={s.deliveryPreview} disabled={busy || uncertain || recovering || checkingDelivery}>
        <legend>{tr("تحقّق من التوصيل أولًا", "Check delivery first")}</legend>
        <p className={s.hint}>{tr("المدينة تكفي للبدء، من غير اسم أو جوال أو عنوان.", "Start with your city. No name, phone number or street address needed.")}</p>
        {fields.filter(field => field.key === "city" || field.key === "region").map(({ key, label, placeholder, autoComplete, maxLength }) => (
          <label key={key}>{english ? fieldLabels[key][0] : label}
            <input required maxLength={maxLength} autoComplete={autoComplete} placeholder={english ? fieldLabels[key][1] : placeholder}
              type="text" value={form[key]} onChange={event => updateField(key, event.target.value)} />
          </label>
        ))}
        <button type="button" onClick={() => void checkDelivery()}>{checkingDelivery ? tr("جاري التحقق…", "Checking…") : tr("تحقّق من التوصيل", "Check delivery")}</button>
        {deliveryError && <p role="alert">{deliveryError}</p>}
        {delivery && <div role="status">
          {delivery.status === "available" && <p>{tr("التوصيل متاح. التكلفة التقديرية:", "Delivery is available. Estimated shipping:")} <strong>{delivery.shippingCost?.toFixed(2)} {tr("ر.س", "SAR")}</strong>{tr("، وتتأكد عند إتمام الطلب.", ". Confirmed at checkout.")}</p>}
          {delivery.status === "needs_region" && <p>{tr("أضف المنطقة لنتأكد من التغطية والتكلفة.", "Add your region to check coverage and shipping cost.")}</p>}
          {delivery.status === "unavailable" && <p>{tr("لا يظهر توصيل لهذه الوجهة حاليًا.", "Delivery is not currently available for this destination.")}</p>}
          {delivery.status === "confirm_at_checkout" && <p>{tr("شركة الشحن تؤكّد التغطية والسعر عند إتمام الطلب.", "The carrier will confirm coverage and price at checkout.")}</p>}
          {delivery.status === "not_required" && <p>{tr("هذه المنتجات لا تحتاج إلى شحن.", "These items do not require shipping.")}</p>}
          {delivery.pickup && <p>{tr("تتيح البسطة الاستلام للطلبات المسجّلة بالتحويل البنكي.", "This stall offers pickup for signed-in orders paid by bank transfer.")}</p>}
        </div>}
      </fieldset>
      <fieldset disabled={busy || uncertain || recovering || checkingDelivery}>
        <legend>{tr("بيانات الطلب", "Order details")}</legend>
        {fields.filter(field => field.key !== "city" && field.key !== "region").map(({ key, label, placeholder, autoComplete, maxLength }) => (
          <label key={key}>{english ? fieldLabels[key][0] : label}
            <input
              required maxLength={maxLength} autoComplete={autoComplete} placeholder={english ? fieldLabels[key][1] : placeholder}
              type={key === "phone" ? "tel" : "text"} value={form[key]}
              onChange={event => updateField(key, event.target.value)}
            />
          </label>
        ))}
      </fieldset>
      {(bankAvailable || electronicAvailable) ? <label>{tr("طريقة الدفع","Payment method")}
        <select value={paymentMethod} disabled={busy || uncertain || recovering} onChange={e => { setPaymentMethod(e.target.value === "BANK_TRANSFER" ? "BANK_TRANSFER" : e.target.value === "CREDIT_CARD" ? "CREDIT_CARD" : "CASH_ON_DELIVERY"); setQuote(null); setAcceptedTerms(false); }}>
          <option value="CASH_ON_DELIVERY">{tr("الدفع عند الاستلام","Cash on delivery")}</option>
          {bankAvailable && <option value="BANK_TRANSFER">{tr("التحويل البنكي","Bank transfer")}</option>}
          {electronicAvailable && <option value="CREDIT_CARD">{tr("الدفع الإلكتروني عبر ميسر","Online payment via Moyasar")}</option>}
        </select>
      </label> : <p>{tr("طريقة الدفع: الدفع عند الاستلام","Payment method: Cash on delivery")}</p>}
      <p className={`${s.hint} ${s.guestNotice}`}><Info size={18} strokeWidth={1.7} aria-hidden="true" /><span>{tr("احتفظ برابط متابعة طلبك وافتحه من المتصفح نفسه.","Keep the order tracking link and open it in the same browser.")}</span></p>
      {quote && (
        <dl className={s.totals}>
          {([
            [tr("المنتجات","Items"), quote.subtotal], [tr("الشحن","Shipping"), quote.shippingCost], [tr("رسوم الدفع","Payment fee"), quote.codFee],
            [tr("الضريبة","Tax"), quote.taxAmount], [tr("الإجمالي","Total"), quote.total],
          ] as const).map(([label, value]) => (
            <div key={label}><dt>{label}</dt><dd>{value.toFixed(2)} {english?"SAR":"ر.س"}</dd></div>
          ))}
        </dl>
      )}
      {quote && <label className={s.consent}><input type="checkbox" checked={acceptedTerms} disabled={busy || uncertain} onChange={e => setAcceptedTerms(e.target.checked)} /><span>{tr("أوافق على","I agree to the")} <a href={english?"/en/terms":"/terms"} target="_blank" rel="noopener noreferrer">{tr("الشروط والأحكام","terms and conditions")}</a> {tr("و","and")} <a href={english?"/en/privacy":"/privacy"} target="_blank" rel="noopener noreferrer">{tr("سياسة الخصوصية","privacy policy")}</a>{tr("، واستخدام بياناتي لتجهيز وتوصيل الطلب.",", and the use of my data to prepare and deliver the order.")}</span></label>}
      {error && <p role="alert">{error}</p>}
      <button disabled={busy || recovering || checkingDelivery || (!!quote && !acceptedTerms)}>{busy || recovering ? tr("لحظة من فضلك…","Please wait…") : quote ? (paymentMethod === "BANK_TRANSFER" ? tr("إنشاء الطلب وعرض الحساب البنكي","Place order and view bank details") : paymentMethod === "CREDIT_CARD" ? tr("إنشاء الطلب ومتابعة الدفع","Place order and continue to payment") : tr("تأكيد الطلب","Confirm order")) : tr("احسب تكلفة الطلب","Calculate order total")}</button>
    </form>
  );
}
