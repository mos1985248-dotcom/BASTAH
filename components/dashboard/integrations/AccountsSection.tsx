// حفظ وإدارة روابط الحسابات — لا يُعد حفظ الرابط تفويض OAuth أو تأكيد النشر.
"use client";

import { useState } from "react";
import { Trash2, CheckCircle2, Plug } from "lucide-react";
import { api, ApiError } from "@/lib/api-client";
import f from "../forms.module.css";
import s from "./integrations.module.css";
import type { MerchantIntegrations } from "./types";

const BRAND: Record<string, { mark: string; color: string }> = {
  instagram: { mark: "IG", color: "#b72c78" },
  tiktok: { mark: "♪", color: "#202329" },
  snapchat: { mark: "SC", color: "#8a7000" },
  x: { mark: "X", color: "#202329" },
  facebook: { mark: "f", color: "#1877f2" },
  youtube: { mark: "▶", color: "#c62626" },
};

export default function AccountsSection({ data, onChanged }: { data: MerchantIntegrations; onChanged: () => void }) {
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [editing, setEditing] = useState("");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function open(platform: string, url = "") {
    setDrafts(d => ({ ...d, [platform]: url }));
    setEditing(platform);
    setConsent(false);
    setError("");
    setNotice("");
  }

  const add = async (platform: string) => {
    if (!consent || busy) return;
    setBusy(platform); setError(""); setNotice("");
    try {
      await api.post("/api/stores/marketing-links", { platform, url: (drafts[platform] ?? "").trim() });
      setEditing(""); setConsent(false);
      setNotice("تم حفظ رابط الحساب. لا يعني ذلك تفويض النشر.");
      onChanged();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "تعذّر حفظ الرابط");
    } finally { setBusy(""); }
  };

  const remove = async (platform: string) => {
    if (busy || !window.confirm("إزالة رابط الحساب من بسطة مارت؟")) return;
    setBusy(platform); setError(""); setNotice("");
    try {
      await api.delete(`/api/stores/marketing-links/${encodeURIComponent(platform)}`);
      if (editing === platform) { setEditing(""); setConsent(false); }
      setNotice("تمت إزالة الرابط.");
      onChanged();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "تعذّر إزالة الرابط");
    } finally { setBusy(""); }
  };

  return (
    <section className={s.section}>
      <h2 className={s.h2}>حسابات التواصل</h2>
      <p className={s.lead}>احفظ روابط حسابات بسطتك. لا نطلب كلمات المرور أو مفاتيح الحسابات.</p>
      {error && <p className={f.err} role="alert">{error}</p>}
      {notice && <p className={f.ok} role="status">{notice}</p>}
      {data.platforms.length === 0 && <p className={s.empty}>لا توجد منصات متاحة حاليًا.</p>}
      <div className={s.accountGrid}>
        {data.platforms.map((p) => {
          const link = data.links.find(l => l.platform === p.key);
          const isEditing = editing === p.key;
          const brand = BRAND[p.key] ?? { mark: "•", color: "var(--ui-green-deep)" };
          return (
            <article key={p.key} className={s.account}>
              <div className={s.accountHead}>
                <span className={s.brandMark} style={{ color: brand.color }} aria-hidden="true">{brand.mark}</span>
                <div className={s.accountInfo}>
                  <h3 className={s.platform}>{p.label}</h3>
                  <span className={s.accountStatus}>{link ? <><CheckCircle2 size={13} aria-hidden="true" /> رابط محفوظ</> : "لا يوجد رابط محفوظ"}</span>
                </div>
              </div>
              {link && !isEditing && <span dir="ltr" className={s.url} title={link.url}>{link.url}</span>}
              {isEditing ? (
                <form className={s.editor} onSubmit={e => { e.preventDefault(); void add(p.key); }}>
                  <label className={f.fieldWrap}><span className={f.fieldLabel}>رابط الحساب</span>
                    <input dir="ltr" type="url" required placeholder={p.example} value={drafts[p.key] ?? ""} onChange={e => setDrafts(d => ({ ...d, [p.key]: e.target.value }))} className={`${f.field} ${f.ltr}`} disabled={!!busy} />
                  </label>
                  <label className={s.consent}><input type="checkbox" required checked={consent} onChange={e => setConsent(e.target.checked)} disabled={!!busy} /><span>أوافق على إرسال محتوى بسطتي وأحداثها (مثل السلات المتروكة) إلى نظام التكاملات عند تشغيل الخدمات.</span></label>
                  <div className={s.actions}>
                    <button type="submit" className={`${f.btnSm} ${f.btnPrimary}`} disabled={!!busy || !consent || !(drafts[p.key] ?? "").trim()}>{busy === p.key ? "جاري الحفظ…" : "حفظ الرابط"}</button>
                    <button type="button" className={f.btnSm} onClick={() => setEditing("")} disabled={!!busy}>إلغاء</button>
                  </div>
                </form>
              ) : (
                <div className={s.actions}>
                  <button type="button" className={`${f.btnSm} ${link ? "" : f.btnPrimary}`} onClick={() => open(p.key, link?.url)} disabled={!!busy}>
                    {!link && <Plug size={14} aria-hidden="true" />}{link ? "تعديل الرابط" : "إضافة الحساب"}
                  </button>
                  {link && <button type="button" onClick={() => void remove(p.key)} disabled={!!busy} className={`${f.btnSm} ${f.btnDanger}`}><Trash2 size={14} aria-hidden="true" /> إزالة</button>}
                </div>
              )}
            </article>
          );
        })}
      </div>
      <p className={s.footnote}>يمكنك إزالة روابط حساباتك في أي وقت. إزالة جميع الروابط المتاحة توقف إرسال الأحداث التي تتطلب حسابًا خارجيًا، ولا تلغي تفويضًا خارجيًا مستقلًا إن وُجد.</p>
    </section>
  );
}
