// components/dashboard/DaftariDashboardCard.tsx
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api-client";
import { uiVars } from "@/components/ui/vars";
import s from "./home.module.css";

interface MonthSummary { income: number; expenses: number; refunds: number; netProfit: number }

export default function DaftariDashboardCard({ plan }: { plan: string }) {
  const [summary, setSummary] = useState<MonthSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const hasAccess = plan !== "FREE";

  useEffect(() => {
    if (!hasAccess) {
      setLoading(false);
      return;
    }
    api
      .get<{ monthSummary: MonthSummary }>("/api/daftari/entries?summaryOnly=1")
      .then((d) => setSummary(d.monthSummary))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [hasAccess]);

  return (
    <section className={s.card} style={uiVars} aria-labelledby="daftari-card-title">
      <div className={s.cardHead}>
        <div>
          <h2 id="daftari-card-title" className={s.cardTitle}>دفاتري — محاسبة بسيطة</h2>
          <p className={s.cardSub}>ملخص القيود اليدوية هذا الشهر</p>
        </div>
        <Link prefetch={false} href={hasAccess ? "/dashboard/daftari" : "/pricing"} className={s.more}>
          {hasAccess ? "افتح دفاتري" : "رقّ للتفعيل"}
        </Link>
      </div>
      <div className={s.cardBody}>
        {!hasAccess && (
          <p className={s.muted} style={{ margin: 0 }}>
            متاحة من باقة بسطة مارت نمو فما فوق — تتبّع مبيعاتك ومصروفاتك وأرباحك بسهولة
          </p>
        )}
        {hasAccess && loading && <p className={s.muted} style={{ margin: 0 }} role="status">جاري التحميل...</p>}
        {hasAccess && !loading && summary && (
          <div className={s.mini}>
            <MiniStat label="مبيعات مسجلة يدويًا" value={`${summary.income} ر.س`} color="var(--ui-green)" />
            <MiniStat label="مصروفات الشهر" value={`${summary.expenses} ر.س`} color="var(--ui-danger)" />
            <MiniStat label="صافي الحركات المسجلة" value={`${summary.netProfit} ر.س`} color="var(--ui-green-deep)" />
          </div>
        )}
      </div>
    </section>
  );
}

function MiniStat({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className={s.miniItem}>
      <span className={s.miniLabel}>{label}</span>
      <span className={s.miniValue} style={{ color }}>{value}</span>
    </div>
  );
}
