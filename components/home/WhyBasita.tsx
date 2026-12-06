// components/home/WhyBasita.tsx
import { formatNumber } from "@/lib/format-number";
import { t } from "@/theme";
import { uiVars } from "@/components/ui/vars";
import WhyVisual from "./WhyVisual";
import { SHIPPING_FEE_COPY } from "@/src/config/site";
import s from "./why.module.css";

const FEATURES = [
  { n: 1, title: "عرض المنتجات", desc: "مساحة لعرض المنتجات والتعريف بحكاية بسطتك" },
  { n: 2, title: "بدون عمولة على مبيعاتك", desc: SHIPPING_FEE_COPY },
  { n: 3, title: "أدوات متكاملة", desc: "لإدارة متجرك بسهولة" },
  { n: 4, title: "منتجات من أيادٍ سعودية", desc: "بأصالة الصنعة المحلية" },
  { n: 5, title: "الدعم والمساعدة", desc: "طلبات دعم من صفحة المساعدة أو داخل منيرة" },
];

export default function WhyBasita() {
  return (
    <section
      aria-labelledby="why-heading"
      className={s.section}
      style={{ ...uiVars, maxWidth: t.layout.containerMaxWidth }}
    >
      <div className={s.grid}>
        <div className={s.copy}>
          <h2 data-home-reveal id="why-heading" className={s.title} style={{ fontFamily: t.typography.fontFamily.display }}>
            لماذا بسطة مارت؟
          </h2>
          <p className={s.lead}>
            مساحة للأسر المنتجة لعرض منتجاتها والوصول إلى عملاء داخل السعودية.
          </p>

          <ol className={s.list} data-home-reveal-group>
            {FEATURES.map((f) => (
              <li key={formatNumber(f.n, "ar", { minimumIntegerDigits: 2, useGrouping: false })} className={s.row} data-home-reveal>
                <span className={s.num} style={{ fontFamily: t.typography.fontFamily.display }} aria-hidden="true">
                  {formatNumber(f.n, "ar", { minimumIntegerDigits: 2, useGrouping: false })}
                </span>
                <div>
                  <h3 className={s.rowTitle}>{f.title}</h3>
                  <p className={s.rowDesc}>{f.desc}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <WhyVisual />
      </div>
    </section>
  );
}
