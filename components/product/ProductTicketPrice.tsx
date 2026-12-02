import { sar } from "@/lib/i18n/catalog-en";
import s from "./buy.module.css";

export default function ProductTicketPrice({ price, comparePrice, english = false }: {
  price: number;
  comparePrice: number | null;
  english?: boolean;
}) {
  const previous = comparePrice !== null && comparePrice > price ? comparePrice : null;
  const discount = previous === null ? 0 : Math.round(((previous - price) / previous) * 100);
  return (
    <div className={s.priceTicket}>
      <div className={s.priceRow}>
        <span className={s.price}>{english ? sar(price) : price}</span>
        {!english && <span className={s.unit}>ر.س</span>}
        {previous !== null && <del className={s.compare}>{english ? sar(previous) : `${previous} ر.س`}</del>}
        {discount > 0 && <span className={s.sale}>{english ? `${discount}% off` : `خصم ${discount}٪`}</span>}
      </div>
    </div>
  );
}
