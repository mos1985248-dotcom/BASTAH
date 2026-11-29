"use client";

import { useEffect, useState, type FormEvent } from "react";
import { api } from "@/lib/api-client";
import { Plus, TicketPercent } from "lucide-react";
import f from "../forms.module.css";
import s from "./marketing.module.css";

type Coupon = { id: string; code: string; discountType: string; discountValue: number; isActive: boolean; usedCount: number; maxUses: number | null; minOrderAmt: number | null; expiresAt: string | null };
export default function CouponsSection() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  async function load() {
    const result = await api.get<{ coupons: Coupon[] }>("/api/marketing/coupons");
    setCoupons(result.coupons);
  }
  useEffect(() => { void load().catch(() => { setLoadFailed(true); setNotice("تعذّر تحميل الكوبونات."); }).finally(() => setLoading(false)); }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    setBusy(true);
    try {
      await api.post("/api/marketing/coupons", {
        code: fields.get("code"),
        discountType: fields.get("type"),
        discountValue: Number(fields.get("amount")),
        minOrderAmt: fields.get("minimum") ? Number(fields.get("minimum")) : undefined,
        maxUses: fields.get("uses") ? Number(fields.get("uses")) : undefined,
        expiryDate: fields.get("expiry") || undefined,
      });
      form.reset();
      await load();
      setShowForm(false);
      setLoadFailed(false);
      setNotice("تم حفظ المسودة. فعّل الكوبون ليصبح متاحًا للعملاء.");
    } catch (error) { setNotice(error instanceof Error ? error.message : "تعذّر الحفظ."); }
    finally { setBusy(false); }
  }

  async function toggle(coupon: Coupon) {
    setBusy(true);
    try {
      await api.patch("/api/marketing/coupons", { id: coupon.id, isActive: !coupon.isActive });
      await load();
      setNotice(coupon.isActive ? "تم إيقاف الكوبون." : "تم تفعيل الكوبون.");
    } catch (error) { setNotice(error instanceof Error ? error.message : "تعذّر تحديث الكوبون."); }
    finally { setBusy(false); }
  }

  return <section className={s.sec}>
    <div className={s.secHead}>
      <h2 className={s.h2}><TicketPercent size={18} strokeWidth={1.8} aria-hidden="true" />كوبونات الخصم</h2>
      <button type="button" className={`${f.btnSm} ${showForm ? "" : f.btnPrimary}`} aria-expanded={showForm} disabled={busy} onClick={() => setShowForm(v => !v)}>
        <Plus size={15} aria-hidden="true" /> {showForm ? "إلغاء" : "كوبون جديد"}
      </button>
    </div>
    <p className={s.lead}>أنشئ رمز خصم لبسطتك، وحدد قيمته وشروطه ثم فعّله عند الحاجة.</p>
    {showForm && <form className={s.couponForm} onSubmit={submit}>
      <label className={f.fieldWrap}><span className={f.fieldLabel}>رمز الخصم</span><input className={`${f.field} ${f.ltr}`} name="code" required minLength={3} maxLength={32} dir="ltr" placeholder="SAVE10" /></label>
      <label className={f.fieldWrap}><span className={f.fieldLabel}>نوع الخصم</span><select className={f.field} name="type"><option value="percentage">نسبة مئوية</option><option value="fixed">مبلغ ثابت</option></select></label>
      <label className={f.fieldWrap}><span className={f.fieldLabel}>القيمة</span><input className={f.field} name="amount" type="number" min="0.01" step="0.01" required placeholder="10" /></label>
      <label className={f.fieldWrap}><span className={f.fieldLabel}>الحد الأدنى للطلب (ر.س)</span><input className={f.field} name="minimum" type="number" min="0" step="0.01" placeholder="اختياري" /></label>
      <label className={f.fieldWrap}><span className={f.fieldLabel}>الحد الأقصى للاستخدام</span><input className={f.field} name="uses" type="number" min="1" step="1" placeholder="اختياري" /></label>
      <label className={f.fieldWrap}><span className={f.fieldLabel}>آخر يوم للاستخدام (بتوقيت الرياض)</span><input className={f.field} name="expiry" type="date" /></label>
      <div className={s.couponActions}><button type="submit" className={f.cta} disabled={busy}>{busy ? "جاري الحفظ..." : "حفظ المسودة"}</button></div>
    </form>}
    {notice && <p className={s.lead} role="status">{notice}</p>}
    {loading ? <p className={s.lead} role="status">جاري تحميل الكوبونات...</p> : loadFailed ? <button type="button" className={f.btnSm} onClick={() => { setLoading(true); void load().then(() => { setLoadFailed(false); setNotice(""); }).catch(() => setNotice("تعذّر تحميل الكوبونات.")).finally(() => setLoading(false)); }}>إعادة المحاولة</button> : coupons.length === 0 ? <p className={s.empty}>لا توجد كوبونات بعد.</p> : <div className={s.list}>{coupons.map(coupon => (
      <article className={s.card} key={coupon.id}>
        <div className={s.cardTop}><p className={s.cardTitle}><bdi>{coupon.code}</bdi> · {coupon.discountValue} {coupon.discountType === "percentage" ? "%" : "ر.س"}</p><span className={`${f.pill} ${coupon.isActive ? f.pillOk : f.pillOff}`}>{coupon.isActive ? "مفعّل" : "غير مفعّل"}</span></div>
        <p className={s.couponMeta}><span>الاستخدام: {coupon.usedCount}{coupon.maxUses !== null ? ` من ${coupon.maxUses}` : ""}</span>
        {coupon.minOrderAmt !== null && <span>الحد الأدنى: {coupon.minOrderAmt} ر.س</span>}
        {coupon.expiresAt && <span>آخر يوم: {new Date(new Date(coupon.expiresAt).getTime() - 1).toLocaleDateString("ar-SA-u-ca-gregory", { timeZone: "Asia/Riyadh" })}</span>}</p>
        <div className={f.itemActions}><button type="button" className={`${f.btnSm} ${coupon.isActive ? "" : f.btnPrimary}`} disabled={busy} onClick={() => toggle(coupon)}>{coupon.isActive ? "إيقاف" : "تفعيل"}</button></div>
      </article>
    ))}</div>}
  </section>;
}
