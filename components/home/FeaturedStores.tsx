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
      data-section-reveal=""
      aria-labelledby="stores-heading"
      className={s.section}
      style={{ ...uiVars, maxWidth: t.layout.containerMaxWidth }}
    >
      <div className={`${s.header} ${s.walkwayHomeHeader}`} data-munira-clear="">
        <WalkwayHeading id="stores-heading" titleClassName={s.title}
          desktopDescription={<p className={s.sub}>منتجات من بسطات الأسر السعودية</p>}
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
          <p>تُضاف بسطات جديدة من الأسر المنتجة</p>
        </div>
      )}

      {stores && stores.length > 0 && (
        <StoreLane>
          {stores.map(store => <StallCard key={store.id} store={store} compact />)}
            <div className={s.endCard}>
              <h3 className={s.endTitle}>بسطات من الأسر المنتجة</h3>
              <p className={s.endText}>منتجات تعرضها الأسر السعودية في بسطاتها</p>
              <a href="/marketplace?view=stores#stores" className={s.endCta}>استعراض البسطات</a>
            </div>
        </StoreLane>
      )}
    </section>
  );
}
