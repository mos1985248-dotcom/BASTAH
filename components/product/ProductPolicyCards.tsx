// components/product/ProductPolicyCards.tsx
// كل قيمة من إعدادات المتجر الحقيقية، ولا بطاقة تُعرض بدون بيانات.
import { CreditCard, RotateCcw, Truck, type LucideIcon } from "lucide-react";
import { uiVars } from "@/components/ui/vars";
import type { ProductDetail } from "./types";
import s from "./extras.module.css";

export default function ProductPolicyCards({ product, english = false }: { product: ProductDetail; english?: boolean }) {
  const info = product.store.publicInfo;
  if (!info) return null;

  const cards: { Icon: LucideIcon; title: string; text: string }[] = [];
  if (info.returnPolicyDays != null) {
    cards.push({
      Icon: RotateCcw,
      title: english ? "Returns" : "سياسة الإرجاع",
      text: english ? "See the returns policy for conditions and exceptions." : "شروط الإرجاع والاستثناءات موضّحة في سياسة الإرجاع.",
    });
  }
  if (info.shippingCoverage?.trim() || info.deliveryPartner?.trim()) {
    cards.push({
      Icon: Truck,
      title: english ? "Shipping and delivery" : "الشحن والتوصيل",
      text: english ? "Delivery within Saudi Arabia, where available. Options and costs are shown at checkout." : "التوصيل داخل السعودية حسب التغطية. تظهر الخيارات والتكلفة عند إتمام الطلب.",
    });
  }
  if (info.paymentMethods?.some(method => method.trim())) {
    cards.push({ Icon: CreditCard, title: english ? "Payment options" : "وسائل الدفع", text: english ? "Available payment methods are shown at checkout." : "تظهر طرق الدفع المتاحة عند إتمام الطلب." });
  }
  if (cards.length === 0) return null;

  return (
    <ul className={s.policies} style={uiVars} aria-label={english ? "Stall policies" : "سياسات المتجر"}>
      {cards.map(({ Icon, title, text }) => (
        <li key={title} className={s.policy}>
          <Icon size={22} strokeWidth={1.6} aria-hidden="true" />
          <h3 className={s.policyTitle}>{title}</h3>
          <p className={s.policyText}>{text}</p>
        </li>
      ))}
    </ul>
  );
}
