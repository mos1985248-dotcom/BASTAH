// app/dashboard/integrations/page.tsx — «التكاملات» للتاجر: ربط حساباته الخارجية
// وإدارتها، وعرض الخدمات التي فعّلتها الإدارة. الإعداد التقني كله عند الإدارة.
"use client";

import { useEffect, useState } from "react";
import { FeatureGate, useStoreFeatures } from "@/components/dashboard/marketing/FeatureGate";
import { Plug } from "lucide-react";
import { api, ApiError } from "@/lib/api-client";
import LoadingState from "@/components/dashboard/ui/LoadingState";
import ErrorState from "@/components/dashboard/ui/ErrorState";
import AccountsSection from "@/components/dashboard/integrations/AccountsSection";
import ServicesSection from "@/components/dashboard/integrations/ServicesSection";
import type { MerchantIntegrations } from "@/components/dashboard/integrations/types";

import { uiVars } from "@/components/ui/vars";
import f from "@/components/dashboard/forms.module.css";
import s from "@/components/dashboard/integrations/integrations.module.css";

export default function IntegrationsPage() {
  const { features, error: permissionError } = useStoreFeatures();
  const allowed = features?.social?.allowed;
  const [data, setData] = useState<MerchantIntegrations | null>(null);
  const [error, setError] = useState("");

  const load = () => {
    setError("");
    api.get<MerchantIntegrations>("/api/stores/marketing-links").then(setData).catch((err) => setError(err instanceof ApiError ? err.message : "تعذّر تحميل التكاملات"));
  };
  useEffect(() => { if (allowed) load(); }, [allowed]);

  if (permissionError) return <ErrorState message={permissionError} />;
  if (!allowed) return <div className={f.page} style={uiVars}><FeatureGate access={features?.social} title="التكاملات الاجتماعية" description="أدر روابط حساباتك الخارجية والخدمات التي تتيحها الإدارة.">{null}</FeatureGate></div>;

  if (error) return <div className={f.page} style={uiVars}><ErrorState message={error} onRetry={load} /></div>;
  if (!data) return <div className={f.page} style={uiVars}><LoadingState /></div>;

  return (
    <div className={`${f.page} ${s.page}`} style={uiVars} dir="rtl">
      <div className={f.head}>
        <div>
          <h1 className={`${s.title} ${s.titleRow}`}>
            <Plug size={24} strokeWidth={1.8} aria-hidden="true" />
            التكاملات
          </h1>
          <p className={f.sub}>أدر روابط حسابات بسطتك وتابع جاهزية خدمات التكامل.</p>
        </div>
      </div>
      <div className={s.summary} aria-label="ملخص التكاملات">
        <div className={s.summaryItem}><span>المنصات المتاحة</span><strong>{data.platforms.length}</strong></div>
        <div className={s.summaryItem}><span>روابط الحسابات المحفوظة</span><strong>{data.links.length}</strong></div>
        <div className={s.summaryItem}><span>الخدمات المهيّأة</span><strong>{data.services.length}</strong></div>
      </div>
      <div className={s.layout}>
        <AccountsSection data={data} onChanged={load} />
        <div className={s.side}>
          <ServicesSection services={data.services} />
          <section className={s.section}>
            <h2 className={s.h2}>كيف تعمل التكاملات؟</h2>
            <ol className={s.steps}>
              <li>أضف رابط حسابك واحفظه.</li>
              <li>تُهيّئ الإدارة مزوّد التكامل المركزي.</li>
              <li>يتطلب النشر الفعلي تفويض حسابك لدى المنصة الخارجية.</li>
            </ol>
            <a href="/dashboard/marketing" className={f.link}>الانتقال إلى التسويق والتحليلات</a>
          </section>
        </div>
      </div>
    </div>
  );
}
