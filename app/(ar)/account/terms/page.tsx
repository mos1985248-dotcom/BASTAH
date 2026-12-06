"use client";

import { useCallback, useEffect, useState } from "react";
import AuthShell from "@/components/auth/AuthShell";
import AuthError from "@/components/auth/AuthError";
import s from "@/components/auth/auth.module.css";
import { api } from "@/lib/api-client";
import { useCurrentUser } from "@/app/providers";

type Acceptance = { version: string; acceptedAt: string | null };

export default function AccountTermsPage() {
  const { user, loading } = useCurrentUser();
  const [record, setRecord] = useState<Acceptance | null>(null);
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    setError(""); setRecord(null); setChecked(false);
    try { setRecord(await api.get<Acceptance>("/api/auth/terms")); }
    catch { setError("تعذّر قراءة الموافقة. حاول مجددًا."); }
  }, []);
  useEffect(() => { if (user?.id) void load(); }, [user?.id, load]);
  const save = async () => {
    if (!record || !checked || busy) return;
    setBusy(true); setError("");
    try {
      setRecord(await api.post<Acceptance>("/api/auth/terms", { version: record.version, accepted: true }));
    } catch { setError("تعذّر حفظ الموافقة. أعد تحميل الصفحة وحاول مجددًا."); }
    finally { setBusy(false); }
  };
  return <AuthShell title="الشروط والخصوصية" subtitle="راجع الشروط وسياسة الخصوصية قبل المتابعة." scene="home" compact>
    <div className={s.stack}>
      {loading ? <p role="status">جاري التحقق من الحساب…</p> : !user ? <a className={s.btn} href="/login?redirect=%2Faccount%2Fterms">تسجيل الدخول</a> : <>
        <p className={s.stepText}><a href="/terms" target="_blank" rel="noopener noreferrer">الشروط والأحكام</a> و<a href="/privacy" target="_blank" rel="noopener noreferrer">سياسة الخصوصية</a></p>
        {record ? <>
          <p className={s.stepText}>الإصدار: <span dir="ltr">{record.version}</span></p>
          {record.acceptedAt ? <>
            <p role="status">تم تسجيل موافقتك على الإصدار الحالي.</p>
            <a href={user.role === "SELLER" ? "/dashboard" : user.role === "ADMIN" || user.role === "SUPER_ADMIN" ? "/admin" : "/marketplace"} className={s.btn}>متابعة</a>
          </> : <>
            <label><input type="checkbox" checked={checked} onChange={event => setChecked(event.target.checked)} /> قرأت الشروط وسياسة الخصوصية وأوافق عليهما.</label>
            <button type="button" className={s.btn} disabled={!checked || busy} onClick={save}>{busy ? "جاري الحفظ…" : "تأكيد الموافقة"}</button>
          </>}
        </> : error ? <button type="button" className={s.btn} onClick={load}>إعادة المحاولة</button> : <p role="status">جاري تحميل الموافقة…</p>}
        <AuthError message={error} />
      </>}
    </div>
  </AuthShell>;
}
