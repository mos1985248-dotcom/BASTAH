"use client";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Plus } from "lucide-react";
import { api } from "@/lib/api-client";
import s from "@/components/dashboard/forms.module.css";

type Category = { id: string; nameAr: string; slug: string; isActive: boolean; sortOrder: number; _count: { products: number } };
export default function CategoriesSection() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [nameAr, setNameAr] = useState("");
  const [slug, setSlug] = useState("");
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    setLoading(true); setError("");
    try { setCategories((await api.get<{ categories: Category[] }>("/api/admin/categories")).categories); }
    catch (e) { setError(e instanceof Error ? e.message : "تعذّر تحميل الفئات"); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    try {
      await api.post("/api/admin/categories", { nameAr, slug });
      setNameAr(""); setSlug(""); setShowForm(false);
      setNotice("تمت إضافة الفئة، وستظهر في السوق وقائمة المنتجات.");
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "تعذّر إضافة الفئة"); }
    finally { setBusy(false); }
  }
  return <section className={s.panel} style={{ fontFamily: 'var(--font-readex), "Readex Pro", sans-serif' }}>
    <div className={s.panelHead}>
      <div><h2 className={s.panelTitle}>فئات السوق</h2><p className={s.panelSub}>الفئات المشتركة بين الرئيسية والسوق ومنتجات التجار.</p></div>
      <button type="button" className={`${s.btnSm} ${s.btnPrimary}`} onClick={() => setShowForm(v => !v)} aria-expanded={showForm}><Plus size={16} />{showForm ? "إلغاء" : "فئة جديدة"}</button>
    </div>
    <div className={s.panelBody}>
      {showForm && <form className={s.formBox} onSubmit={submit}>
        <div className={s.two}>
          <label className={s.fieldWrap}><span className={s.fieldLabel}>اسم الفئة</span><input className={s.field} value={nameAr} onChange={e => setNameAr(e.target.value)} minLength={2} maxLength={80} required /></label>
          <label className={s.fieldWrap}><span className={s.fieldLabel}>رمز الفئة للرابط (بالإنجليزية)</span><input dir="ltr" className={`${s.field} ${s.ltr}`} value={slug} onChange={e => setSlug(e.target.value.toLowerCase())} pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={80} placeholder="coffee" required /></label>
        </div>
        <div><button type="submit" className={s.cta} disabled={busy}>{busy ? "جاري الحفظ…" : "إضافة الفئة"}</button></div>
      </form>}
      {error && <p className={s.err} role="alert">{error}</p>}
      {notice && <p className={s.ok} role="status">{notice}</p>}
      {loading ? <p role="status">جاري تحميل الفئات…</p> : categories.map(category => <div className={s.item} key={category.id}>
        <div><p className={s.itemName}>{category.nameAr}</p><p className={s.itemMeta}><bdi>{category.slug}</bdi> · {category._count.products} منتج</p></div>
        <span className={`${s.pill} ${category.isActive ? s.pillOk : s.pillOff}`}>{category.isActive ? "مفعّلة" : "غير مفعّلة"}</span>
      </div>)}
      {!loading && error && <button type="button" className={s.btnSm} onClick={() => void load()}>إعادة المحاولة</button>}
      {!loading && !error && !categories.length && <p className={s.help}>لا توجد فئات.</p>}
    </div>
  </section>;
}
