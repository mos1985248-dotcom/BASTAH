import { t } from "@/theme";
import { uiVars } from "@/components/ui/vars";
import type { PlanConfig } from "@/components/pricing/plan-types";
import PlanCard from "./PlanCard";
import { SHIPPING_FEE_COPY } from "@/src/config/site";
import s from "./plans.module.css";

export default function PlansSection({ plans }: { plans: PlanConfig[] | null }) {
  return (
    <section
      data-section-reveal=""
      aria-labelledby="plans-heading"
      className={s.section}
      style={{ ...uiVars, maxWidth: t.layout.containerMaxWidth }}
    >
      <div className={s.header}>
        <h2 id="plans-heading" className={s.title} style={{ fontFamily: t.typography.fontFamily.display }}>
          باقات تناسب كل أسرة منتجة
        </h2>
        <p className={s.sub}>بدون عمولة على مبيعاتك — {SHIPPING_FEE_COPY}</p>
      </div>

      {plans?.length ? (
        <div className={s.grid}>
          {plans.map(plan => <PlanCard key={plan.plan} plan={plan} />)}
        </div>
      ) : <p role="status">{plans ? "لا توجد باقات متاحة الآن." : "تعذّر عرض الباقات الآن."}</p>}

      <a href="/pricing" className={s.compare}>
        مقارنة كل الميزات بالتفصيل
      </a>
    </section>
  );
}
