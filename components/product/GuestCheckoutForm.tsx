"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Info } from "lucide-react";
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

export default function GuestCheckoutForm({ storeId, items, redirectPath, onComplete }: {
  storeId: string;
  items: GuestProductLine[];
  redirectPath: string;
  onComplete?: () => void;
}) {
  const [form, setForm] = useState({ name: "", phone: "", city: "", region: "", address: "" });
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


  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current || recovering) return;
    inFlight.current = true;
    setBusy(true);
    setError("");
    const payload = { ...form, storeId, items: items.map(({ productId, variantId, quantity }) => ({ productId, variantId, quantity })), paymentMethod };
    try {
      if (!quote) {
        setQuote(await api.post<Quote>("/api/guest-checkout/quote", payload));
        return;
      }
      if (!acceptedTerms) { setError("وافق على الشروط وسياسة الخصوصية قبل تأكيد الطلب."); return; }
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
      setError(rejected ? cause.message : "تعذّر التحقق من النتيجة. حاول مرة أخرى من هنا.");
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  if (order) return (
    <div className={s.form} role="status">
      <h2>تم استلام طلبك</h2>
      <div className={s.productList}>{items.map(item => <GuestProductSummary key={`${item.productId}:${item.variantId ?? ""}`} item={item} showStock={false} />)}</div>
      <p>رقم الطلب <bdi>{order.orderNumber}</bdi></p>
      <p>الإجمالي {order.total.toFixed(2)} ر.س</p>
      <a href={`/guest-order?id=${encodeURIComponent(order.orderId)}`}>{order.paymentMethod === "BANK_TRANSFER" ? "عرض الحساب البنكي ورفع الإيصال" : order.paymentMethod === "CREDIT_CARD" ? "الانتقال للدفع الإلكتروني" : "تابع طلبك"}</a>
    </div>
  );

  return (
    <form className={s.form} onSubmit={submit}>
      <h2>الشراء كزائر</h2>
      <div className={s.productList} aria-label="المنتجات المختارة">{items.map(item => <GuestProductSummary key={`${item.productId}:${item.variantId ?? ""}`} item={item} />)}</div>
      <a href={`/login?redirect=${encodeURIComponent(redirectPath)}`}>لديك حساب؟ سجّل الدخول</a>
      <fieldset disabled={busy || uncertain || recovering}>
        {fields.map(({ key, label, placeholder, autoComplete, maxLength }) => (
          <label key={key}>{label}
            <input
              required maxLength={maxLength} autoComplete={autoComplete} placeholder={placeholder}
              type={key === "phone" ? "tel" : "text"} value={form[key]}
              onChange={(event) => {
                setForm({ ...form, [key]: event.target.value });
                setQuote(null);
              }}
            />
          </label>
        ))}
      </fieldset>
      {(bankAvailable || electronicAvailable) ? <label>طريقة الدفع
        <select value={paymentMethod} disabled={busy || uncertain || recovering} onChange={e => { setPaymentMethod(e.target.value === "BANK_TRANSFER" ? "BANK_TRANSFER" : e.target.value === "CREDIT_CARD" ? "CREDIT_CARD" : "CASH_ON_DELIVERY"); setQuote(null); setAcceptedTerms(false); }}>
          <option value="CASH_ON_DELIVERY">الدفع عند الاستلام</option>
          {bankAvailable && <option value="BANK_TRANSFER">التحويل البنكي</option>}
          {electronicAvailable && <option value="CREDIT_CARD">الدفع الإلكتروني عبر ميسر</option>}
        </select>
      </label> : <p>طريقة الدفع: الدفع عند الاستلام</p>}
      <p className={`${s.hint} ${s.guestNotice}`}><Info size={18} strokeWidth={1.7} aria-hidden="true" /><span>لا تحتاج إلى إنشاء حساب. احتفظ برابط متابعة طلبك وافتحه من المتصفح نفسه.</span></p>
      {quote && (
        <dl className={s.totals}>
          {([
            ["المنتجات", quote.subtotal], ["الشحن", quote.shippingCost], ["رسوم الدفع", quote.codFee],
            ["الضريبة", quote.taxAmount], ["الإجمالي", quote.total],
          ] as const).map(([label, value]) => (
            <div key={label}><dt>{label}</dt><dd>{value.toFixed(2)} ر.س</dd></div>
          ))}
        </dl>
      )}
      {quote && <label className={s.consent}><input type="checkbox" checked={acceptedTerms} disabled={busy || uncertain} onChange={e => setAcceptedTerms(e.target.checked)} /><span>أوافق على <a href="/terms" target="_blank" rel="noopener noreferrer">الشروط والأحكام</a> و<a href="/privacy" target="_blank" rel="noopener noreferrer">سياسة الخصوصية</a>، واستخدام بياناتي لتجهيز وتوصيل الطلب.</span></label>}
      {error && <p role="alert">{error}</p>}
      <button disabled={busy || recovering || (!!quote && !acceptedTerms)}>{busy || recovering ? "لحظة من فضلك…" : quote ? (paymentMethod === "BANK_TRANSFER" ? "إنشاء الطلب وعرض الحساب البنكي" : paymentMethod === "CREDIT_CARD" ? "إنشاء الطلب ومتابعة الدفع" : "تأكيد الطلب") : "احسب تكلفة الطلب"}</button>
    </form>
  );
}
