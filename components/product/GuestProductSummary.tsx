import { ShoppingBag } from "lucide-react";
import s from "./guest-checkout.module.css";
export type GuestProductLine = { productId: string; variantId?: string; quantity: number; name?: string; nameAr?: string; nameEn?: string | null; image?: string | null; maxQuantity?: number };
export default function GuestProductSummary({item,showStock=true,english=false}:{item:GuestProductLine;showStock?:boolean;english?:boolean}) {
  return <div className={s.productLine}>
    <span className={s.productImage}>{item.image ? <img src={item.image} alt="" width={62} height={62} loading="lazy" /> : <ShoppingBag size={24} strokeWidth={1.5} aria-hidden="true" />}</span>
    <div className={s.productText}>
      <a href={`${english?"/en":""}/products/${encodeURIComponent(item.productId)}`}>{(english ? item.nameEn?.trim() || item.nameAr : item.nameAr) || item.name || (english?"Selected product":"المنتج المختار")}</a>
      <span className={s.productQuantity}><span>{english?"Quantity:":"الكمية المطلوبة:"} {item.quantity}</span>{showStock && typeof item.maxQuantity === "number" && <span>{english?"Available:":"المتوفر:"} {item.maxQuantity} {!english&&(item.maxQuantity === 1 ? "قطعة" : item.maxQuantity >= 3 && item.maxQuantity <= 10 ? "قطع" : "قطعة")}</span>}</span>
    </div>
  </div>;
}
