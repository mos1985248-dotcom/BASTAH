import { AlertTriangle, Store } from "lucide-react";
import { t } from "@/theme";
import { uiVars } from "@/components/ui/vars";
import type { HomeStore } from "./StoreCard";
import StallCard from "./StallCard";
import StoreLane from "./StoreLane";
import WalkwayHeading from "@/components/marketplace/WalkwayHeading";
import s from "./stalls.module.css";

export default function FeaturedStores({ stores }: { stores: HomeStore[] | null }) {
  const error = stores === null;
  const empty = stores?.length === 0;

  return (
    <section
      aria-labelledby="stores-heading"
      className={s.section}
      style={{ ...uiVars, maxWidth: t.layout.containerMaxWidth }}
    >
      <div className={`${s.header} ${s.walkwayHomeHeader}`} data-munira-clear="">
        <WalkwayHeading id="stores-heading" titleClassName={s.title}
          desktopDescription={<p className={s.sub}>اكتشف بسطات الأسر المنتجة ومنتجات سعودية أصيلة</p>}
        />
        <a href="/marketplace?view=stores#stores" className={s.all}>كل البسطات</a>
      </div>

      {error && (
        <div role="alert" className={s.notice}>
          <AlertTriangle size={26} strokeWidth={1.8} aria-hidden="true" />
          <p>تعذّر تحميل البسطات</p>
        </div>
      )}

      {empty && (
        <div className={s.notice}>
          <Store size={26} strokeWidth={1.8} aria-hidden="true" />
          <p className={s.noticeTitle}>لا توجد بسطات مميّزة حالياً</p>
          <p>تابعنا قريبًا — نضيف بسطات جديدة من الأسر المنتجة باستمرار</p>
        </div>
      )}

      {stores && stores.length > 0 && (
        <StoreLane>
          {stores.map(store => <StallCard key={store.id} store={store} reveal compact />)}
            <div className={s.endCard}>
              <h3 className={s.endTitle}>اكتشف بسطات تستحق الثقة</h3>
              <p className={s.endText}>جودة، أصالة، وتاريخ من شغف الأسر السعودية</p>
              <a href="/marketplace?view=stores#stores" className={s.endCta}>تصفّح جميع المتاجر</a>
            </div>
        </StoreLane>
      )}
    </section>
  );
}
