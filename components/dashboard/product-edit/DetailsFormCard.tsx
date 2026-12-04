// components/dashboard/product-edit/DetailsFormCard.tsx
import { Loader2, Sparkles } from "lucide-react";
import { uiVars } from "@/components/ui/vars";
import MuniraDescriptionField from "../MuniraDescriptionField";
import s from "../forms.module.css";

interface FormState {
  nameAr: string; nameEn: string; price: string; quantity: string; shortDescAr: string; shortDescEn: string; categoryId?: string;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className={s.fieldWrap}>
      <span className={s.fieldLabel}>{label}</span>
      {children}
    </label>
  );
}

export default function DetailsFormCard({
  form, onChange, onTranslate, translating, onSave, saving, quantityLocked, children,
}: {
  form: FormState;
  onChange: (k: keyof FormState, v: string) => void;
  onTranslate: () => void;
  translating: boolean;
  onSave: () => void;
  saving: boolean;
  quantityLocked?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <section className={s.panel} style={uiVars} aria-labelledby="pe-details">
      <div className={s.panelHead}><h2 id="pe-details" className={s.panelTitle}>البيانات</h2></div>
      <div className={s.panelBody}>
        <Field label="اسم المنتج">
          <input className={s.field} value={form.nameAr} onChange={(e) => onChange("nameAr", e.target.value)} />
        </Field>
        <div className={s.two}>
          <Field label="السعر (ر.س)">
            <input className={`${s.field} ${s.ltr}`} type="number" value={form.price} onChange={(e) => onChange("price", e.target.value)} />
          </Field>
          <Field label="الكمية">
            <input
              className={`${s.field} ${s.ltr}`}
              type="number"
              value={form.quantity}
              onChange={(e) => onChange("quantity", e.target.value)}
              disabled={quantityLocked}
              title={quantityLocked ? "تُحسب من كميات المتغيرات" : undefined}
            />
          </Field>
        </div>
        <MuniraDescriptionField label="وصف مختصر (عربي)" productName={form.nameAr} categoryId={form.categoryId} value={form.shortDescAr} onChange={v => onChange("shortDescAr", v)} disabled={saving || translating} />

        <button type="button" className={`${s.cta} ${s.ghost}`} onClick={onTranslate} disabled={saving || translating || !form.nameAr.trim()} style={{ alignSelf: "flex-start" }}>
          {translating ? <Loader2 size={15} strokeWidth={1.9} aria-hidden="true" /> : <Sparkles size={15} strokeWidth={1.8} aria-hidden="true" />}
          {translating ? "جاري الترجمة بمنيرة..." : "ترجمة للإنجليزي تلقائياً (منيرة)"}
        </button>

        <div className={s.two}>
          <Field label="Product name (English)">
            <input className={`${s.field} ${s.ltr}`} dir="ltr" maxLength={150} value={form.nameEn} onChange={(e) => onChange("nameEn", e.target.value)} />
          </Field>
          <Field label="Short description (English)">
            <textarea className={`${s.field} ${s.ltr}`} style={{ minHeight: 48, padding: "12px 14px" }} dir="ltr" maxLength={500} value={form.shortDescEn} onChange={(e) => onChange("shortDescEn", e.target.value)} rows={2} />
          </Field>
        </div>

        {children}
        <button type="button" className={s.cta} onClick={onSave} disabled={saving || translating}>
          {saving ? "جاري الحفظ..." : "حفظ التعديلات"}
        </button>
      </div>
    </section>
  );
}
