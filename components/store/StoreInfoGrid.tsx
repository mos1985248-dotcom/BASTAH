// components/store/StoreInfoGrid.tsx
import { Calendar, CreditCard, FileText, Package, RotateCcw, Truck, type LucideIcon } from "lucide-react";
import { yearsActiveFrom } from "@/lib/store-helpers";
import type { StoreDetail } from "./types";
import s from "./about.module.css";

export default function StoreInfoGrid({ store, english = false }: { store: StoreDetail; english?: boolean }) {
  const info = store.publicInfo;
  const years = yearsActiveFrom(store.createdAt);
  const days = info?.returnPolicyDays;

  const items: { Icon: LucideIcon; label: string; value: string }[] = english ? [
    { Icon: Calendar, label: "Years in business", value: years > 0 ? `${years} ${years === 1 ? "year" : "years"}` : "New stall" },
    { Icon: FileText, label: "Licence number", value: info?.licenseNumber || "Not listed" },
    { Icon: Truck, label: "Delivery partner", value: info?.deliveryPartner || "Not listed" },
    { Icon: CreditCard, label: "Payment methods", value: info?.paymentMethods?.length ? info.paymentMethods.map(method => ({"مدى":"Mada", "الدفع عند الاستلام":"Cash on delivery", "تحويل بنكي":"Bank transfer", "التحويل البنكي":"Bank transfer"} as Record<string,string>)[method.trim()] ?? method).join(" · ") : "Check at checkout" },
    { Icon: RotateCcw, label: "Return window", value: days ? `${days} ${days === 1 ? "day" : "days"} from delivery` : "Check the return policy" },
    { Icon: Package, label: "Local pickup", value: store.pickupEnabled ? "Available at the stall location" : "Not available" },
  ] : [
    { Icon: Calendar, label: "سنوات النشاط", value: years > 0 ? `${years} ${years === 1 ? "سنة" : "سنوات"}` : "بسطة جديدة" },
    { Icon: FileText, label: "رقم الترخيص", value: info?.licenseNumber || "غير مُدرَج" },
    { Icon: Truck, label: "شركة الشحن", value: info?.deliveryPartner || "غير محددة" },
    { Icon: CreditCard, label: "طرق الدفع", value: info?.paymentMethods?.length ? info.paymentMethods.join(" · ") : "غير محددة" },
    {
      Icon: RotateCcw,
      label: "سياسة الإرجاع",
      value: days !== undefined ? `${days} ${days === 1 ? "يوم" : "أيام"} من الاستلام` : "غير محددة",
    },
    { Icon: Package, label: "الاستلام الشخصي", value: store.pickupEnabled ? "متاح من موقع البسطة" : "غير متاح" },
  ];

  return (
    <section aria-label={english ? "Stall information" : "معلومات البسطة"} className={s.infoSection}>
      <dl className={s.info}>
        {items.map(({ Icon, label, value }) => (
          <div key={label} className={s.infoItem}>
            <dt className={s.infoLabel}>
              <span className={s.infoIcon}><Icon size={18} strokeWidth={1.7} aria-hidden="true" /></span>
              <span>{label}</span>
            </dt>
            <dd className={s.infoValue}><bdi lang={english && /\p{Script=Arabic}/u.test(value) ? "ar" : undefined}>{value}</bdi></dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
