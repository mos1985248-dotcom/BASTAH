// app/dashboard/page.tsx
// المنطق (جلب الملخص والمتجر وحالات الدخول) كما كان حرفياً؛ التغيير في التخطيط والعرض فقط.
"use client";

import Link from "next/link";
import { useEffect, useState, useCallback } from "react";
import dynamic from "next/dynamic";
import { Wallet, Receipt, PackageCheck, Eye, Star, AlertTriangle } from "lucide-react";
import { api } from "@/lib/api-client";
import { useCurrentUser } from "@/app/providers";
import { uiVars } from "@/components/ui/vars";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import KpiCard from "@/components/dashboard/KpiCard";
import KpiGridSkeleton from "@/components/dashboard/KpiGridSkeleton";
import SalesTrendChart, { SalesPoint } from "@/components/dashboard/SalesTrendChart";
import RecentOrdersCard from "@/components/dashboard/RecentOrdersCard";
import QuickActionsBar from "@/components/dashboard/QuickActionsBar";
import DaftariDashboardCard from "@/components/dashboard/DaftariDashboardCard";
const StoreSettingsQuickEdit = dynamic(() => import("@/components/dashboard/StoreSettingsQuickEdit"), { ssr: false, loading: () => <p role="status">جاري تحميل الإعدادات…</p> });
import StorePreviewCard from "@/components/dashboard/StorePreviewCard";
import { DashboardOrder } from "@/components/dashboard/RecentOrderRow";
import s from "@/components/dashboard/home.module.css";

interface Summary {
  totalSales: { value: number; changePct: number };
  totalOrders: { value: number; changePct: number };
  totalProducts: { value: number; changePct: number };
  totalVisitors: { value: number; changePct: number };
  rating: { avg: number; count: number };
  salesTrend: SalesPoint[];
  recentOrders: DashboardOrder[];
}

interface FullStore {
  nameAr: string; nameEn: string | null; slug: string; shortDesc: string | null; logo: string | null; coverImage: string | null;
  whatsapp: string | null; city: string | null;
  latitude: number | null; longitude: number | null; pickupEnabled: boolean;
  publicInfo: {
    storyAr: string | null; videoUrl: string | null; storyTags: string[];
    workingHours: string | null; licenseNumber: string | null;
    deliveryPartner: string | null; paymentMethods: string[]; returnPolicyDays: number;
  } | null;
  subscription: { plan: string; status: string } | null;
}

export default function SellerDashboard() {
  const { user, loading: userLoading, error: userError, refresh } = useCurrentUser();
  const storeId = user?.store?.id;
  const [summary, setSummary] = useState<Summary | null>(null);
  const [store, setStore] = useState<FullStore | null>(null);
  const [loading, setLoading] = useState(true);
  const [summaryError, setSummaryError] = useState(false);
  const [storeError, setStoreError] = useState(false);
  const [retry, setRetry] = useState(0);
  const reload = useCallback(() => setRetry(n => n + 1), []);

  useEffect(() => {
    if (!storeId) { setStore(null); setSummary(null); return; }
    let active = true;
    setStore(null); setSummary(null);
    setLoading(true); setSummaryError(false); setStoreError(false);
    // Do not fail both sections when only one request fails.
    async function load() {
      try {
        const result = await api.get<{ store: FullStore }>("/api/dashboard/store");
        if (active) setStore(result.store);
      } catch { if (active) setStoreError(true); }
      if (!active) return;
      try {
        const result = await api.get<Summary>("/api/dashboard/summary");
        if (active) setSummary(result);
      } catch { if (active) setSummaryError(true); }
      finally { if (active) setLoading(false); }
    }
    void load();
    return () => { active = false; };
  }, [storeId, retry]);

  const wrap = (children: React.ReactNode) => <div className={s.page} style={uiVars}>{children}</div>;

  if (userLoading) return wrap(<p className={s.muted} role="status">جاري التحميل...</p>);
  if (!user && userError) return wrap(<div className={s.empty}><p className={s.emptyTitle}>{userError}</p><button type="button" className={s.cta} onClick={() => void refresh()}>إعادة المحاولة</button></div>);
  if (!user) {
    return wrap(
      <div className={s.empty}>
        <p className={s.emptyTitle}>يجب تسجيل الدخول أولاً</p>
        <a href="/login?redirect=/dashboard" className={s.cta}>تسجيل الدخول</a>
      </div>,
    );
  }
  if (!user.store) {
    return wrap(
      <div className={s.empty}>
        <p className={s.emptyTitle}>لا توجد بسطة مرتبطة بحسابك بعد</p>
        <Link prefetch={false} href="/dashboard/create-store" className={s.cta}>إنشاء بسطة</Link>
      </div>,
    );
  }

  return (
    <div className={s.page} style={uiVars}>
      <DashboardHeader storeName={store?.nameAr ?? "بسطتك"} storeSlug={user.store.slug} subscriptionStatus={store?.subscription?.status} />

      {(summaryError || storeError) && (
        <div className={s.err} role="alert">
          <AlertTriangle size={15} strokeWidth={1.8} aria-hidden="true" />
          {storeError && summaryError ? "تعذّر تحميل البيانات مؤقتًا." : storeError ? "تعذّر تحميل بيانات بسطتك." : "تعذّر تحميل ملخص المبيعات."}
          <button type="button" onClick={reload} className={s.cta}>إعادة المحاولة</button>
        </div>
      )}

      {loading ? (
        <KpiGridSkeleton />
      ) : summary ? (
        <div className={s.kpis}>
          <KpiCard icon={Wallet} value={`${summary.totalSales.value.toFixed(0)} ر.س`} label="إجمالي المبيعات (هذا الشهر)" changePct={summary.totalSales.changePct}
            zeroMessage={summary.totalSales.value === 0 ? "بانتظار مبيعات هذا الشهر" : undefined} highlighted />
          <KpiCard icon={Receipt} value={String(summary.totalOrders.value)} label="عدد الطلبات" changePct={summary.totalOrders.changePct}
            zeroMessage={summary.totalOrders.value === 0 ? "بانتظار طلبات هذه الفترة" : undefined} />
          <KpiCard icon={PackageCheck} value={String(summary.totalProducts.value)} label="عدد المنتجات" changePct={summary.totalProducts.changePct} />
          <KpiCard icon={Eye} value={String(summary.totalVisitors.value)} label="الزوار (٣٠ يوم)" changePct={summary.totalVisitors.changePct} />
          <KpiCard icon={Star} value={summary.rating.avg.toFixed(1)} label={`التقييمات (${summary.rating.count})`} />
        </div>
      ) : null}

      <QuickActionsBar />

      {summary && (
        <div className={s.row2}>
          <SalesTrendChart data={summary.salesTrend} />
          <RecentOrdersCard orders={summary.recentOrders} />
        </div>
      )}

      {store && (
        <div className={s.pair}>
          {!loading && <DaftariDashboardCard plan={store.subscription?.plan ?? "FREE"} />}
          <StorePreviewCard store={{ nameAr: store.nameAr, shortDesc: store.shortDesc, logo: store.logo, coverImage: store.coverImage, whatsapp: store.whatsapp, slug: store.slug }} />
        </div>
      )}

      {store && (
        <div id="settings">
          <StoreSettingsQuickEdit
              store={{
                slug: store.slug, nameAr: store.nameAr, nameEn: store.nameEn, shortDesc: store.shortDesc, logo: store.logo, coverImage: store.coverImage, whatsapp: store.whatsapp, city: store.city,
                storyAr: store.publicInfo?.storyAr ?? null, videoUrl: store.publicInfo?.videoUrl ?? null,
                storyTags: store.publicInfo?.storyTags ?? [], workingHours: store.publicInfo?.workingHours ?? null,
                licenseNumber: store.publicInfo?.licenseNumber ?? null, deliveryPartner: store.publicInfo?.deliveryPartner ?? null,
                paymentMethods: store.publicInfo?.paymentMethods ?? [], returnPolicyDays: store.publicInfo?.returnPolicyDays ?? null,
                latitude: store.latitude, longitude: store.longitude, pickupEnabled: store.pickupEnabled,
              }}
              onSaved={(identity) => setStore((prev) => (prev ? { ...prev, ...identity } : prev))}
          />
        </div>
      )}
    </div>
  );
}
