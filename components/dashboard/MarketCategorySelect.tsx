"use client";
import { useMarketCategories } from "@/components/categories/useMarketCategories";
import s from "./forms.module.css";

export default function MarketCategorySelect({ value, onChange, disabled }: { value: string; onChange: (value: string) => void; disabled?: boolean }) {
  const { categories, loading, error, reload } = useMarketCategories();
  return <div>
    <label className={s.fieldWrap}>
      <span className={s.fieldLabel}>فئة المنتج في السوق</span>
      <select className={s.field} value={value} onChange={event => onChange(event.target.value)} disabled={disabled || loading || !!error}>
        <option value="" disabled={!!value}>{loading ? "جاري تحميل الفئات…" : "اختر الفئة"}</option>
        {value && !categories.some(item => item.id === value) && <option value={value}>الفئة الحالية (غير متاحة للاختيار)</option>}
        {categories.map(item => <option key={item.id} value={item.id}>{item.nameAr}</option>)}
      </select>
    </label>
    {error ? <p className={s.help} role="status">{error} <button type="button" className={s.btnSm} onClick={reload}>إعادة المحاولة</button></p> : <p className={s.help}>تحدد الفئة مكان ظهور المنتج في سوق بسطة مارت، وهي مستقلة عن قسم بسطتك.</p>}
  </div>;
}
