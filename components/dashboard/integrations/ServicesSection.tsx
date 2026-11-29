// الخدمات المهيأة من الإدارة؛ لا تعني تفويض الحساب أو نجاح النشر.
import { CheckCircle2, Plug } from "lucide-react";
import s from "./integrations.module.css";
import type { ServiceView } from "./types";

export default function ServicesSection({ services }: { services: ServiceView[] }) {
  return (
    <section className={s.section}>
      <h2 className={s.h2}>الخدمات المتاحة</h2>
      <p className={s.lead}>حالة إعداد الخدمات المركزية لدى بسطة مارت.</p>
      {services.length === 0 ? (
        <div className={s.notice}>
          <Plug size={19} strokeWidth={1.8} aria-hidden="true" />
          <div><p className={s.sName}>بانتظار إعداد الإدارة</p><p className={s.sDesc}>يمكنك حفظ روابط حساباتك الآن. إرسال الأحداث والنشر غير متاحين من خلال التكاملات حتى إعداد الخدمة والتفويض اللازم.</p></div>
        </div>
      ) : (
        <div className={s.serviceList}>
          {services.map(sv => (
            <div key={sv.key} className={s.service}>
              <CheckCircle2 size={18} strokeWidth={1.8} aria-hidden="true" />
              <div><p className={s.sName}>{sv.label}</p><p className={s.sDesc}>{sv.description}</p><span className={s.accountStatus}>مهيّأة للإرسال</span></div>
            </div>
          ))}
          <p className={s.footnote}>جاهزية الإرسال لا تعني أن المنصة الخارجية أكدت النشر.</p>
        </div>
      )}
    </section>
  );
}
