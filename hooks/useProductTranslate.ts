// hooks/useProductTranslate.ts
// نقل حرفي لمنطق الترجمة التلقائية (منيرة) من صفحة تعديل المنتج — بلا تغيير سلوك،
// فقط لإبقاء الصفحة ضمن حد الأسطر بعد إضافة بطاقة المتغيرات.
"use client";

import { useRef, useState } from "react";

export function useProductTranslate(
  form: { nameAr: string; shortDescAr: string },
  onResult: (r: { nameEn: string; shortDescEn: string }) => void,
  onError: (message: string) => void
) {
  const [translating, setTranslating] = useState(false);
  const pending = useRef(false);
  const current = useRef(form);
  current.current = form;

  const translateToEnglish = async () => {
    if (pending.current || !form.nameAr.trim()) return;
    pending.current = true;
    setTranslating(true);
    onError("");
    try {
      const res = await fetch("/api/ai/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: form.nameAr, description: form.shortDescAr, from: "ar", to: "en" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? "فشل الترجمة");
      if (current.current.nameAr !== form.nameAr || current.current.shortDescAr !== form.shortDescAr) throw new Error("تغيّرت بيانات المنتج، أعد الترجمة.");
      if (typeof data.title !== "string" || !data.title.trim() || data.title.length > 150 || (typeof data.description === "string" && data.description.length > 500)) throw new Error("راجع طول الترجمة وأعد المحاولة.");
      if (form.shortDescAr.trim() && (typeof data.description !== "string" || !data.description.trim() || data.description.trim() === form.shortDescAr.trim())) throw new Error("لم يكتمل وصف المنتج بالإنجليزية، أعد المحاولة.");
      onResult({ nameEn: data.title.trim(), shortDescEn: typeof data.description === "string" ? data.description.trim() : "" });
    } catch (err: any) {
      onError(err.message ?? "تعذّر الترجمة");
    } finally {
      pending.current = false;
      setTranslating(false);
    }
  };

  return { translating, translateToEnglish };
}
