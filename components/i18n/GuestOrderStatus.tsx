"use client";

import { useCallback, useEffect, useState, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { api } from "@/lib/api-client";
import { uiVars } from "@/components/ui/vars";
import s from "@/components/product/guest-checkout.module.css";
import { displayName } from "@/lib/i18n/catalog-en";
import GuestProductSummary from "@/components/product/GuestProductSummary";

const states: Record<string, string> = {
  PENDING: "بانتظار تأكيد التاجر", CONFIRMED: "تم التأكيد", PROCESSING: "قيد التجهيز",
  SHIPPED: "تم الشحن", DELIVERED: "تم التسليم", CANCELLED: "أُلغي الطلب", RETURNED: "تم الإرجاع",
};

type GuestOrder = { items?: { productId: string; variantId: string | null; nameAr: string; nameEn?: string | null; quantity: number; image: string | null }[]; orderNumber: string; status: string; total: number; paymentMethod: string; paymentStatus: string; bankTransferSubmittedAt: string | null; bankAccount: { iban: string; accountHolder: string; bankName: string } | null };

export default function OrderStatus({english=false}:{english?:boolean}={}) {
  const tr=(ar:string,en:string)=>english?en:ar;
  const statusEn:Record<string,string>={PENDING:"Awaiting confirmation",CONFIRMED:"Confirmed",PROCESSING:"Preparing order",SHIPPED:"Shipped",DELIVERED:"Delivered",CANCELLED:"Cancelled",RETURNED:"Returned",REFUNDED:"Refunded",PAID:"Paid",FAILED:"Failed"};
  const Container = english ? "section" : "main";
  const search = useSearchParams();
  const id = search.get("id") ?? "";
  const paymentReturn = english && search.get("paymentReturn") === "1";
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

  const pay = useCallback(async (start: boolean) => {
    if (lock.current) return;
    lock.current = true; setBusy(true); setUploadError("");
    try {
      const result = await api.post<{ paymentUrl?: string; paymentStatus: string }>("/api/guest-checkout/payment", { id, start, locale:english?"en":"ar" });
      if (start && result.paymentUrl) { window.location.assign(result.paymentUrl); return; }
      setReload(n => n + 1);
    } catch (err) { setUploadError(english?"Unable to verify payment. Check again without paying twice.":err instanceof Error ? err.message : "تعذّر التحقق من الدفع"); }
    finally { lock.current = false; setBusy(false); }
  }, [id, english]);
  const verifiedReturn = useRef<string>();
  useEffect(() => {
    if (paymentReturn && order?.paymentMethod === "CREDIT_CARD" && order.paymentStatus === "PENDING" && verifiedReturn.current !== id) {
      verifiedReturn.current = id;
      void pay(false);
    }
  }, [id, order?.paymentMethod, order?.paymentStatus, pay, paymentReturn]);

  async function upload() {
    if (lock.current || !file || reference.trim().length < 3) return;
    if (file.size > 4 * 1024 * 1024) { setUploadError(tr("الحد الأقصى لصورة الإيصال 4 ميجابايت.","Receipt image must be no larger than 4 MB.")); return; }
    lock.current = true; setBusy(true); setUploadError("");
    try {
      const fd = new FormData(); fd.append("id", id); fd.append("referenceNumber", reference.trim()); fd.append("file", file);
      const res = await fetch("/api/guest-checkout/proof", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "تعذّر رفع الإيصال");
      setReload(n => n + 1);
    } catch (err) { setUploadError(english?"Unable to upload receipt. Try again.":err instanceof Error ? err.message : "تعذّر رفع الإيصال"); }
    finally { lock.current = false; setBusy(false); }
  }

  return (
    <Container className={s.status} style={uiVars} dir={english?"ltr":undefined}>
      <div className={s.form}>
        {english ? <h1>Track guest order</h1> : <h2>متابعة طلب الزائر</h2>}
        {error ? <p role="alert">{tr("الطلب غير متاح في هذه الجلسة.","This order is unavailable in this browser session.")}</p> : order ? (
          <div role="status">
            <p>{tr("رقم الطلب","Order number")} <bdi>{order.orderNumber}</bdi></p>
            <p>{(english?statusEn:states)[order.status] ?? order.status}</p>
            <div className={s.productList}>{order.items?.map(item => <GuestProductSummary key={`${item.productId}:${item.variantId ?? ""}`} item={{ ...item, variantId: item.variantId ?? undefined, name: english ? displayName(item) : item.nameAr }} showStock={false} english={english} />)}</div>
            <p>{tr("الإجمالي","Total")} {order.total.toFixed(2)} {english?"SAR":"ر.س"}</p>
            {order.paymentMethod === "CREDIT_CARD" && <div className={s.form}>
              <h3>{tr("الدفع الإلكتروني عبر ميسر","Online payment via Moyasar")}</h3>
              {order.paymentStatus === "PAID" ? <p>{tr("تم تأكيد الدفع.","Payment confirmed.")}</p> : order.status === "PENDING" && order.paymentStatus === "PENDING" ? <>
                <p>{tr("ادفع عبر صفحة ميسر الآمنة. لا تُدخل بيانات بطاقتك في بسطة مارت.","Pay on Moyasar’s secure payment page. Never enter card details in Bastah Mart.")}</p>
                <button type="button" disabled={busy} onClick={() => void pay(true)}>{busy ? tr("جاري التحقق…","Checking…") : tr("الدفع عبر ميسر","Pay with Moyasar")}</button>
                <button type="button" disabled={busy} onClick={() => void pay(false)}>{tr("تحقق من حالة الدفع","Check payment status")}</button>
                {uploadError && <p role="alert">{uploadError}</p>}
              </> : <p>{tr("حالة الدفع:","Payment status:")} {english?statusEn[order.paymentStatus]??order.paymentStatus:order.paymentStatus}</p>}
            </div>}
            {order.paymentMethod === "BANK_TRANSFER" && (
              <div className={s.form}>
                <h3>{tr("التحويل البنكي","Bank transfer")}</h3>
                {order.paymentStatus === "PAID" ? <p>{tr("تم تأكيد الدفع.","Payment confirmed.")}</p> : order.bankTransferSubmittedAt ? <p>{tr("تم رفع الإيصال — بانتظار مراجعة التاجر.","Receipt uploaded — awaiting merchant review.")}</p> : order.bankAccount ? <>
                  <p>{tr("حوّل المبلغ إلى حساب البسطة، ثم أرفق الإيصال.","Transfer the amount to the stall’s account, then attach your receipt.")}</p>
                  <p>{tr("البنك:","Bank:")} {order.bankAccount.bankName}</p>
                  <p>{tr("اسم صاحب الحساب:","Account holder:")} {order.bankAccount.accountHolder}</p>
                  <p>{tr("الآيبان:","IBAN:")} <bdi>{order.bankAccount.iban}</bdi></p>
                  <label>{tr("الرقم المرجعي","Reference number")}<input value={reference} maxLength={100} onChange={e => setReference(e.target.value)} disabled={busy} /></label>
                  <label>{tr("صورة الإيصال","Receipt image")}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => setFile(e.target.files?.[0] ?? null)} disabled={busy} /></label>
                  {uploadError && <p role="alert">{uploadError}</p>}
                  <button type="button" onClick={() => void upload()} disabled={busy || !file || reference.trim().length < 3}>{busy ? tr("جاري الرفع…","Uploading…") : tr("رفع إثبات التحويل","Upload proof of transfer")}</button>
                </> : <p>{tr("بيانات التحويل غير متاحة لهذا الطلب حالياً.","Bank transfer details are unavailable for this order.")}</p>}
              </div>
            )}
          </div>
        ) : <p role="status">{tr("جارٍ تحميل الطلب…","Loading order…")}</p>}
      </div>
    </Container>
  );
}

