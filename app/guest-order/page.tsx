"use client";

import { Suspense, useEffect, useState, useRef } from "react";
import { useSearchParams } from "next/navigation";
import SiteShell from "@/components/layout/SiteShell";
import { api } from "@/lib/api-client";
import { uiVars } from "@/components/ui/vars";
import s from "@/components/product/guest-checkout.module.css";
import GuestProductSummary from "@/components/product/GuestProductSummary";

const states: Record<string, string> = {
  PENDING: "بانتظار تأكيد التاجر", CONFIRMED: "تم التأكيد", PROCESSING: "قيد التجهيز",
  SHIPPED: "تم الشحن", DELIVERED: "تم التسليم", CANCELLED: "أُلغي الطلب", RETURNED: "تم الإرجاع",
};

type GuestOrder = { items?: { productId: string; variantId: string | null; nameAr: string; quantity: number; image: string | null }[]; orderNumber: string; status: string; total: number; paymentMethod: string; paymentStatus: string; bankTransferSubmittedAt: string | null; bankAccount: { iban: string; accountHolder: string; bankName: string } | null };

function OrderStatus() {
  const id = useSearchParams().get("id") ?? "";
  const [order, setOrder] = useState<GuestOrder | null>(null);
  const [error, setError] = useState(false);
  const [reference, setReference] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [uploadError, setUploadError] = useState("");
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [reload, setReload] = useState(0);
  useEffect(() => {
    let active = true;
    setOrder(null);
    setError(false);
    api.get<GuestOrder>(`/api/guest-checkout/status?id=${encodeURIComponent(id)}`)
      .then((value) => { if (active) setOrder(value); })
      .catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [id, reload]);

  async function pay(start: boolean) {
    if (lock.current) return;
    lock.current = true; setBusy(true); setUploadError("");
    try {
      const result = await api.post<{ paymentUrl?: string; paymentStatus: string }>("/api/guest-checkout/payment", { id, start });
      if (start && result.paymentUrl) { window.location.assign(result.paymentUrl); return; }
      setReload(n => n + 1);
    } catch (err) { setUploadError(err instanceof Error ? err.message : "تعذّر التحقق من الدفع"); }
    finally { lock.current = false; setBusy(false); }
  }

  async function upload() {
    if (lock.current || !file || reference.trim().length < 3) return;
    if (file.size > 4 * 1024 * 1024) { setUploadError("الحد الأقصى لصورة الإيصال 4 ميجابايت."); return; }
    lock.current = true; setBusy(true); setUploadError("");
    try {
      const fd = new FormData(); fd.append("id", id); fd.append("referenceNumber", reference.trim()); fd.append("file", file);
      const res = await fetch("/api/guest-checkout/proof", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "تعذّر رفع الإيصال");
      setReload(n => n + 1);
    } catch (err) { setUploadError(err instanceof Error ? err.message : "تعذّر رفع الإيصال"); }
    finally { lock.current = false; setBusy(false); }
  }

  return (
    <main className={s.status} style={uiVars}>
      <div className={s.form}>
        <h2>متابعة طلب الزائر</h2>
        {error ? <p role="alert">الطلب غير متاح في هذه الجلسة.</p> : order ? (
          <div role="status">
            <p>رقم الطلب <bdi>{order.orderNumber}</bdi></p>
            <p>{states[order.status] ?? order.status}</p>
            <div className={s.productList}>{order.items?.map(item => <GuestProductSummary key={`${item.productId}:${item.variantId ?? ""}`} item={{ ...item, variantId: item.variantId ?? undefined, name: item.nameAr }} showStock={false} />)}</div>
            <p>الإجمالي {order.total.toFixed(2)} ر.س</p>
            {order.paymentMethod === "CREDIT_CARD" && <div className={s.form}>
              <h3>الدفع الإلكتروني عبر ميسر</h3>
              {order.paymentStatus === "PAID" ? <p>تم تأكيد الدفع.</p> : order.status === "PENDING" && order.paymentStatus === "PENDING" ? <>
                <p>ادفع عبر صفحة ميسر الآمنة. لا تُدخل بيانات بطاقتك في بسطة مارت.</p>
                <button type="button" disabled={busy} onClick={() => void pay(true)}>{busy ? "جاري التحقق…" : "الدفع عبر ميسر"}</button>
                <button type="button" disabled={busy} onClick={() => void pay(false)}>تحقق من حالة الدفع</button>
                {uploadError && <p role="alert">{uploadError}</p>}
              </> : <p>حالة الدفع: {order.paymentStatus}</p>}
            </div>}
            {order.paymentMethod === "BANK_TRANSFER" && (
              <div className={s.form}>
                <h3>التحويل البنكي</h3>
                {order.paymentStatus === "PAID" ? <p>تم تأكيد الدفع.</p> : order.bankTransferSubmittedAt ? <p>تم رفع الإيصال — بانتظار مراجعة التاجر.</p> : order.bankAccount ? <>
                  <p>حوّل المبلغ إلى حساب البسطة، ثم أرفق الإيصال.</p>
                  <p>البنك: {order.bankAccount.bankName}</p>
                  <p>اسم صاحب الحساب: {order.bankAccount.accountHolder}</p>
                  <p>الآيبان: <bdi>{order.bankAccount.iban}</bdi></p>
                  <label>الرقم المرجعي<input value={reference} maxLength={100} onChange={e => setReference(e.target.value)} disabled={busy} /></label>
                  <label>صورة الإيصال<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => setFile(e.target.files?.[0] ?? null)} disabled={busy} /></label>
                  {uploadError && <p role="alert">{uploadError}</p>}
                  <button type="button" onClick={() => void upload()} disabled={busy || !file || reference.trim().length < 3}>{busy ? "جاري الرفع…" : "رفع إثبات التحويل"}</button>
                </> : <p>بيانات التحويل غير متاحة لهذا الطلب حالياً.</p>}
              </div>
            )}
          </div>
        ) : <p role="status">جارٍ تحميل الطلب…</p>}
      </div>
    </main>
  );
}

export default function GuestOrderPage() {
  return <SiteShell><Suspense fallback={null}><OrderStatus /></Suspense></SiteShell>;
}
