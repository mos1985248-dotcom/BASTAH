import { sar } from "@/lib/i18n/catalog-en";
import { displayStoreName } from "@/lib/i18n/store-name-en";
import { uiVars } from "@/components/ui/vars";
import s from "./offer-card.module.css";

export interface Offer {
  id: string;
  code: string;
  discountType: string;
  discountValue: number;
  minOrderAmt: number | null;
  expiresAt: string | null;
  store: { nameAr: string; nameEn?: string | null; slug: string };
}

export default function OfferCard({ offer, english = false }: { offer: Offer; english?: boolean }) {
  const { code, discountType, discountValue, expiresAt, minOrderAmt, store } = offer;
  const discount = english
    ? (discountType === "percentage" ? `${discountValue}% off` : `${sar(discountValue)} off`)
    : (discountType === "percentage" ? `خصم ${discountValue}٪` : `خصم ${discountValue} ر.س`);
  const expiry = expiresAt
    ? new Date(expiresAt).toLocaleDateString(english ? "en-GB" : "ar-SA", english ? { timeZone: "Asia/Riyadh" } : undefined)
    : null;
  return (
    <a className={s.ticket} style={uiVars} dir={english ? "ltr" : "rtl"}
      href={english ? `/en/store/${encodeURIComponent(store.slug)}` : `/store/${store.slug}`}>
      <div className={s.body}>
        <strong>{discount}</strong>
        <span><bdi>{english ? displayStoreName(store) : store.nameAr}</bdi></span>
        {minOrderAmt !== null && <small>{english ? `Minimum order: ${sar(minOrderAmt)}` : `بحد أدنى ${minOrderAmt} ر.س للطلب`}</small>}
        {expiry && <small>{english ? `Expires: ${expiry}` : `ينتهي في ${expiry}`}</small>}
      </div>
      <div className={s.stub}>
        <code dir="ltr">{code}</code>
        <span>{english ? "Visit stall" : "زيارة البسطة"}</span>
      </div>
    </a>
  );
}
