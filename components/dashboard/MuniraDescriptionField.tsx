"use client";

import { useId, useRef, useState } from "react";
import Image from "next/image";
import { api } from "@/lib/api-client";
import { PRODUCT_DESCRIPTION_LIMIT } from "@/lib/munira/product-description";
import s from "./forms.module.css";
import m from "./munira-description.module.css";

type Props = { label: string; productName: string; categoryId?: string; value: string; onChange: (value: string) => void; disabled?: boolean };

export default function MuniraDescriptionField({ label, productName, categoryId, value, onChange, disabled }: Props) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [suggestion, setSuggestion] = useState("");
  const [error, setError] = useState("");
  const [generatedFor, setGeneratedFor] = useState("");
  const active = useRef(false);
  const request = useRef<{ key: string; id: string } | null>(null);
  const currentKey = JSON.stringify([productName.trim(), categoryId || "", value]);
  const usable = !!suggestion && generatedFor === currentKey;

  async function generate(again = false) {
    if (active.current || disabled || productName.trim().length < 2) return;
    active.current = true; setBusy(true); setError(""); setOpen(true);
    const payload = { productName: productName.trim(), categoryId: categoryId || undefined, currentDescription: value.trim() || undefined, previousSuggestion: again && usable ? suggestion : undefined };
    const key = JSON.stringify(payload);
    const ticket = request.current?.key === key ? request.current : { key, id: crypto.randomUUID() };
    request.current = ticket;
    try {
      const result = await api.post<{ description: string }>("/api/ai/product-description", { ...payload, requestId: ticket.id });
      setSuggestion(result.description); setGeneratedFor(currentKey);
      request.current = null;
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذّر إنشاء الوصف.");
    } finally { active.current = false; setBusy(false); }
  }

  return <div className={m.field}>
    <div className={m.head}>
      <label htmlFor={id} className={s.fieldLabel}>{label}</label>
      <button type="button" className={s.btnSm} disabled={disabled || busy} aria-expanded={open} aria-controls={id + "-assistant"}
        onClick={() => { setOpen(v => !v); setError(""); }}>
        <Image src="/images/munira-avatar.png" alt="" width={22} height={22} className={m.avatar} />
        {value.trim() ? "حسّن الوصف مع منيرة" : "أنشئ وصفًا مع منيرة"}
      </button>
    </div>
    <textarea id={id} className={`${s.field} ${s.area}`} rows={3} value={value} onChange={e => onChange(e.target.value)} maxLength={PRODUCT_DESCRIPTION_LIMIT} disabled={disabled} aria-describedby={id + "-count"} />
    <span id={id + "-count"} className={m.count}><bdi dir="ltr">{value.length} / {PRODUCT_DESCRIPTION_LIMIT}</bdi> حرف</span>
    {open && <div className={m.assistant} id={id + "-assistant"}>
      <div className={m.intro}><Image src="/images/munira-avatar.png" alt="" width={32} height={32} className={m.avatar} /><div><strong>منيرة</strong><p>أساعدك في صياغة وصف مختصر بناءً على بيانات المنتج.</p></div></div>
      {productName.trim().length < 2 && <p className={s.help}>اكتب اسم المنتج أولًا.</p>}
      {error && <p className={s.err} role="alert">{error}</p>}
      {busy && <p className={s.help} role="status">منيرة تكتب الوصف…</p>}
      {suggestion && <div className={m.preview}><p>{suggestion}</p>{!usable && <small>تغيرت بيانات المنتج؛ أنشئ وصفًا جديدًا قبل استخدامه.</small>}</div>}
      <div className={m.actions}>
        {usable && <button type="button" className={`${s.btnSm} ${s.btnPrimary}`} disabled={busy || disabled} onClick={() => { onChange(suggestion); setSuggestion(""); setOpen(false); }}>استخدام الوصف</button>}
        <button type="button" className={s.btnSm} disabled={disabled || busy || productName.trim().length < 2} onClick={() => void generate(usable)}>{busy ? "جاري الإنشاء…" : usable ? "إعادة التوليد" : value.trim() ? "تحسين الوصف" : "إنشاء وصف"}</button>
        <button type="button" className={s.btnSm} disabled={busy} onClick={() => setOpen(false)}>إغلاق</button>
      </div>
      <p className={s.help}>كل توليد ناجح يُحتسب رسالة من حصة منيرة. راجع الوصف قبل استخدامه.</p>
    </div>}
  </div>;
}
