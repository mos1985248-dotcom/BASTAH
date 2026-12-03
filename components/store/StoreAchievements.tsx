// components/store/StoreAchievements.tsx
import { t } from "@/theme";
import { uiVars } from "@/components/ui/vars";
import sec from "./sections.module.css";
import type { StoreDetail } from "./types";
import s from "./about.module.css";

export default function StoreAchievements({ store, english = false }: { store: StoreDetail; english?: boolean }) {
  const info = store.publicInfo;
  const awaitingReview = store.totalReviews <= 0;
  const items = [
    { value: awaitingReview ? (english ? "Awaiting reviews" : "بانتظار التقييم") : info ? `${Math.round(info.satisfactionRate)}%` : "—", label: english ? "Customer satisfaction" : "رضا العملاء" },
    { value: `${info?.completedOrders ?? store.totalOrders}+`, label: english ? "Completed orders" : "طلبات مكتملة" },
    { value: english && info?.prepTimeDays === "1-3 أيام" ? "1–3 days" : info?.prepTimeDays ?? "—", label: english ? "Preparation time" : "متوسط التجهيز" },
    { value: english && info?.responseSpeed === "<1س" ? "Under 1 hour" : info?.responseSpeed ?? "—", label: english ? "Response time" : "سرعة الرد" },
    { value: String(store.totalProducts), label: english ? "Products" : "المنتجات" },
  ];
  return (
    <section
      aria-label={english ? "The stall in numbers" : "البسطة بالأرقام"}
      className={sec.section}
      style={{ ...uiVars, maxWidth: t.layout.containerMaxWidth }}
    >
      <ul className={s.metrics}>
        {items.map(({ value, label }) => (
          <li key={label} className={s.metric}>
            <span className={`${s.metricValue}${(label === "رضا العملاء" || label === "Customer satisfaction") && awaitingReview ? ` ${s.metricPending}` : ""}`} dir="auto">{value}</span>
            <span className={s.metricLabel}>{label}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
