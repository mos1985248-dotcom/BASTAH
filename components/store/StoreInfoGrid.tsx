import { Calendar, CreditCard, FileText, Package, Truck, type LucideIcon } from "lucide-react";
import { yearsActiveFrom } from "@/lib/store-helpers";
import type { StoreDetail } from "./types";
import s from "./about.module.css";

export default function StoreInfoGrid({ store, english = false }: { store: StoreDetail; english?: boolean }) {
  const info = store.publicInfo;
  const years = yearsActiveFrom(store.createdAt);
  const paymentNames = {"مدى":"Mada", "الدفع عند الاستلام":"Cash on delivery", "تحويل بنكي":"Bank transfer", "التحويل البنكي":"Bank transfer"} as Record<string,string>;
  const payments = info?.paymentMethods?.map(method => method.trim()).filter(Boolean)
    .map(method => english ? paymentNames[method] ?? method : method).join(" · ");

  const items: { Icon: LucideIcon; label: string; value: string }[] = [
    { Icon: Calendar, label: english ? "Years in business" : "سنوات النشاط", value: years > 0 ? (english ? `${years} ${years === 1 ? "year" : "years"}` : `${years} ${years === 1 ? "سنة" : "سنوات"}`) : "" },
    { Icon: FileText, label: english ? "Licence number" : "رقم الترخيص", value: info?.licenseNumber?.trim() || "" },
    { Icon: Truck, label: english ? "Delivery partner" : "شركة الشحن", value: info?.deliveryPartner?.trim() || "" },
    { Icon: CreditCard, label: english ? "Listed payment methods" : "طرق الدفع المعلنة", value: payments || "" },
    { Icon: Package, label: english ? "Local pickup" : "الاستلام الشخصي", value: store.pickupEnabled ? (english ? "Available at the stall location" : "متاح من موقع البسطة") : "" },
  ].filter(item => item.value !== "");

  if (!items.length) return null;
  return (
    <section aria-label={english ? "Stall information" : "معلومات البسطة"} className={s.infoSection}>
      <dl className={s.info}>
        {items.map(({ Icon, label, value }) => (
          <div key={label} className={s.infoItem}>
            <dt className={s.infoLabel}>
              <span className={s.infoIcon}><Icon size={18} strokeWidth={1.6} aria-hidden="true" /></span>
              <span>{label}</span>
            </dt>
            <dd className={s.infoValue}><bdi lang={english && /\p{Script=Arabic}/u.test(value) ? "ar" : undefined}>{value}</bdi></dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
