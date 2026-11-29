// app/dashboard/marketing/page.tsx
// "التسويق والتحليلات": نظرة عامة ومصادر الزيارات حقيقية بالكامل (AnalyticsEvent).
// المحتوى يُنشأ DRAFT ثم يُرسل بزر صريح عبر نظام التكاملات (ربط الحسابات من صفحة التكاملات).
// الحملات الإعلانية تبقى DRAFT — لا إطلاق فعلي بلا Provider أصلي للإعلانات.
"use client";

import { useEffect, useState } from "react";
import { ChartNoAxesCombined, ShoppingCart, TicketPercent, Film, Megaphone } from "lucide-react";
import { FeatureGate, useStoreFeatures } from "@/components/dashboard/marketing/FeatureGate";
import { api, ApiError } from "@/lib/api-client";
import LoadingState from "@/components/dashboard/ui/LoadingState";
import ErrorState from "@/components/dashboard/ui/ErrorState";
import TrafficOverviewSection from "@/components/dashboard/marketing/TrafficOverviewSection";
import AbandonedCartsSection from "@/components/dashboard/marketing/AbandonedCartsSection";
import ContentSection from "@/components/dashboard/marketing/ContentSection";
import CampaignsSection from "@/components/dashboard/marketing/CampaignsSection";
import CouponsSection from "@/components/dashboard/marketing/CouponsSection";
import type { AdCampaignRow, MarketingContentRow } from "@/components/dashboard/marketing/types";
import { uiVars } from "@/components/ui/vars";
import f from "@/components/dashboard/forms.module.css";
import s from "@/components/dashboard/marketing/marketing.module.css";

const SECTIONS = [
  { key: "overview", label: "نظرة عامة", Icon: ChartNoAxesCombined },
  { key: "carts", label: "السلات المتروكة", Icon: ShoppingCart },
  { key: "coupons", label: "كوبونات الخصم", Icon: TicketPercent },
  { key: "content", label: "المحتوى التسويقي", Icon: Film },
  { key: "campaigns", label: "الحملات الإعلانية", Icon: Megaphone },
] as const;
type Section = (typeof SECTIONS)[number]["key"];

export default function MarketingPage() {
  const [section, setSection] = useState<Section>("overview");
  const [visited, setVisited] = useState<Section[]>(["overview"]);
  function selectSection(next: Section) {
    setSection(next);
    setVisited(previous => previous.includes(next) ? previous : [...previous, next]);
  }
  const { features, error: permissionError } = useStoreFeatures();
  const [content, setContent] = useState<MarketingContentRow[] | null>(null);
  const [campaigns, setCampaigns] = useState<AdCampaignRow[] | null>(null);
  const [error, setError] = useState("");

  const load = () => {
    if (!features) return;
    setError("");
    Promise.all([
      features.marketing_content?.allowed ? api.get<{ content: MarketingContentRow[] }>("/api/marketing/content") : Promise.resolve({ content: [] }),
      features.campaigns?.allowed ? api.get<{ campaigns: AdCampaignRow[] }>("/api/marketing/campaigns") : Promise.resolve({ campaigns: [] }),
    ])
      .then(([c, camp]) => {
        setContent(c.content);
        setCampaigns(camp.campaigns);
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : "تعذّر تحميل بيانات التسويق"));
  };

  useEffect(load, [features]); // eslint-disable-line react-hooks/exhaustive-deps

  if (permissionError) return <ErrorState message={permissionError} />;
  if (error) return <div className={f.page} style={uiVars}><ErrorState message={error} onRetry={load} /></div>;
  if (!features || !content || !campaigns) return <LoadingState label="جاري تحميل لوحة التسويق..." />;

  return (
    <div className={f.page} style={uiVars}>
      <div className={s.stack}>
        <header className={s.pageHead}>
          <h1 className={s.pageTitle}>التسويق والتحليلات</h1>
          <p className={s.lead}>تابع أداء بسطتك وأدر أدوات التسويق من مكان واحد.</p>
        </header>
        <nav className={s.sectionNav} aria-label="أقسام التسويق">
          {SECTIONS.map(({ key, label, Icon }) => (
            <button key={key} type="button" aria-pressed={section === key}
              className={`${s.sectionTab} ${section === key ? s.sectionTabOn : ""}`}
              onClick={() => selectSection(key)}>
              <Icon size={18} strokeWidth={1.8} aria-hidden="true" />{label}
            </button>
          ))}
        </nav>
        {visited.includes("overview") && <div className={s.panel} hidden={section !== "overview"}>
          <FeatureGate access={features.traffic} title="إحصاءات الزيارات" description="اطّلع على زيارات بسطتك وطلباتها."><TrafficOverviewSection /></FeatureGate>
        </div>}
        {visited.includes("carts") && <div className={s.panel} hidden={section !== "carts"}>
          <FeatureGate access={features.abandoned_carts} title="السلات المتروكة" description="راجع السلات وأرسل تذكيرًا للعملاء الموافقين."><AbandonedCartsSection /></FeatureGate>
        </div>}
        {visited.includes("coupons") && <div className={s.panel} hidden={section !== "coupons"}>
          <FeatureGate access={features.coupons} title="كوبونات الخصم" description="أدر رموز الخصومات الخاصة ببسطتك."><CouponsSection /></FeatureGate>
        </div>}
        {visited.includes("content") && <div className={s.panel} hidden={section !== "content"}>
          <FeatureGate access={features.marketing_content} title="المحتوى التسويقي" description="جهّز وصف المنتجات والمنشورات والعناوين."><ContentSection content={content} onChanged={load} /></FeatureGate>
        </div>}
        {visited.includes("campaigns") && <div className={s.panel} hidden={section !== "campaigns"}>
          <FeatureGate access={features.campaigns} title="الحملات الإعلانية" description="أنشئ مسودات الحملات وراجع نتائجها المتاحة."><CampaignsSection campaigns={campaigns} onChanged={load} /></FeatureGate>
        </div>}
      </div>
    </div>
  );
}
