// components/store/StoreAchievements.tsx
import { t } from "@/theme";
import { uiVars } from "@/components/ui/vars";
import sec from "./sections.module.css";
import type { StoreDetail } from "./types";
import s from "./about.module.css";

export default function StoreAchievements({ store, english = false }: { store: StoreDetail; english?: boolean }) {
  // Preparation, response and satisfaction fields currently have preset values,
  // not verified measured results. Show only counters backed by actual listings/reviews.
  const items = [
    ...(store.totalReviews > 0 && store.avgRating > 0
      ? [{ value: store.avgRating.toFixed(1), label: english ? "Average rating" : "متوسط التقييم" }]
      : []),
    ...(store.totalProducts > 0
      ? [{ value: String(store.totalProducts), label: english ? "Products" : "المنتجات" }]
      : []),
  ];
  if (items.length === 0) return null;
  return (
    <section
      aria-label={english ? "The stall in numbers" : "البسطة بالأرقام"}
      className={sec.section}
      style={{ ...uiVars, maxWidth: t.layout.containerMaxWidth }}
    >
      <ul className={s.metrics}>
        {items.map(({ value, label }) => (
          <li key={label} className={s.metric}>
            <span className={s.metricValue} dir="auto">{value}</span>
            <span className={s.metricLabel}>{label}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
