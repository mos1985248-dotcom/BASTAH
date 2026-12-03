// components/product/ProductPolicyCards.tsx
// كل قيمة من إعدادات المتجر الحقيقية، ولا بطاقة تُعرض بدون بيانات.
import { CreditCard, RotateCcw, Truck, type LucideIcon } from "lucide-react";
import { uiVars } from "@/components/ui/vars";
import type { ProductDetail } from "./types";
import s from "./extras.module.css";

export default function ProductPolicyCards({ product, english = false }: { product: ProductDetail; english?: boolean }) {
  const info = product.store.publicInfo;
  if (!info) return null;

  const days = info.returnPolicyDays;
  const cards: { Icon: LucideIcon; title: string; text: string }[] = [];
  if (days !== undefined && days !== null) {
    cards.push({
      Icon: RotateCcw,
      title: english ? "Returns" : "سياسة الإرجاع",
      text: english ? (days > 0 ? `Returns are listed within ${days} ${days === 1 ? "day" : "days"} of delivery, subject to the return policy.` : "Check the return policy for this item.") : `يمكنك إرجاع المنتج خلال ${days} ${days === 1 ? "يوم" : "أيام"} من الاستلام، بشرط أن يكون بحالته الأصلية.`,
    });
  }
  if (info.prepTimeDays || info.shippingCoverage) {
    cards.push({
      Icon: Truck,
      title: english ? "Shipping and delivery" : "الشحن والتوصيل",
      text: english ? "Enter your delivery address at checkout to see this stall’s available options and charges." : `تجهيز خلال ${info.prepTimeDays}${info.deliveryPartner ? ` عبر ${info.deliveryPartner}` : ""} — يشحن إلى ${info.shippingCoverage}.`,
    });
  }
  if (info.paymentMethods?.length) {
    cards.push({ Icon: CreditCard, title: english ? "Payment options" : "وسائل الدفع", text: english ? "Available payment methods are shown at checkout." : info.paymentMethods.join(" · ") });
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
