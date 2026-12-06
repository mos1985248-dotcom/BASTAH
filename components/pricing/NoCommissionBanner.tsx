// components/pricing/NoCommissionBanner.tsx
import { HandCoins, Truck, RotateCcw, type LucideIcon } from "lucide-react";
import { formatNumber } from "@/lib/format-number";
import { uiVars } from "@/components/ui/vars";
import s from "./NoCommissionBanner.module.css";
import { SHIPPING_COMMISSION_SAR, SHIPPING_FEE_COPY } from "@/src/config/site";

const POINTS: { Icon: LucideIcon; title: string; desc: string }[] = [
  {
    Icon: HandCoins,
    title: "بدون عمولة على المبيعات",
    desc: "لا تفرض بسطة مارت عمولة على مبيعاتك",
  },
  {
    Icon: Truck,
    title: `رسوم خدمة الشحن ${formatNumber(SHIPPING_COMMISSION_SAR, "ar")} ريال`,
    desc: SHIPPING_FEE_COPY,
  },
  {
    Icon: RotateCcw,
    title: "ترقية أو تغيير الباقة",
    desc: "إدارة باقتك من لوحة التحكم وفق شروط الاشتراك",
  },
];

export default function NoCommissionBanner() {
  return (
    <section aria-label="مزايا الاشتراك في بسطة مارت" className={s.section} style={uiVars}>
      <div className={s.frame}>
        <div className={s.grid}>
          {POINTS.map(({ Icon, title, desc }) => (
            <div key={title} className={s.point}>
              <span className={s.icon} aria-hidden="true"><Icon size={21} strokeWidth={1.8} /></span>
              <div className={s.copy}>
                <h3 className={s.title}>{title}</h3>
                <p className={s.description}>{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
