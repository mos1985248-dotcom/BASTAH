// components/layout/NavTopBar.tsx
import { Heart, Truck, type LucideIcon } from "lucide-react";
import { COVERAGE_TEXT } from "@/src/config/coverage";
import s from "./nav.module.css";
import LanguageSwitch from "@/components/i18n/LanguageSwitch";

// على الجوال يظهر بند الشحن فقط لتجنّب التمرير الأفقي.
const ITEMS: { Icon: LucideIcon; label: string; optional?: boolean }[] = [
  { Icon: Heart, label: "دعم الأسر المنتجة", optional: true },
  { Icon: Truck, label: COVERAGE_TEXT.ar },
];

export default function NavTopBar() {
  return (
    <div className={s.topbar}>
      <div className={s.topbarInner}>
        {ITEMS.map(({ Icon, label, optional }) => (
          <span key={label} className={`${s.topItem} ${optional ? s.topOptional : ""}`}>
            <Icon size={15} strokeWidth={1.8} aria-hidden="true" />
            {label}
          </span>
        ))}
        <span className={s.topLanguage}><LanguageSwitch /></span>
      </div>
    </div>
  );
}
