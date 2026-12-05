// components/marketplace/SortBar.tsx
import s from "./market.module.css";

const OPTIONS = [
  { id: "popular", label: "الترتيب الافتراضي" },
  { id: "newest", label: "الأحدث" },
  { id: "price_asc", label: "السعر: الأقل" },
  { id: "price_desc", label: "السعر: الأعلى" },
];

export default function SortBar({
  total,
  english = false,
  unit,
  countLabel,
  sort,
  onSortChange,
  inStock,
  onInStockChange,
}: {
  total: number;
  english?: boolean;
  unit: string;
  countLabel?: string;
  sort?: string;
  inStock?: boolean;
  onInStockChange?: (value: boolean) => void;
  onSortChange?: (v: string) => void;
}) {
  return (
    <div className={s.toolbar}>
      <span className={s.count}>
        {countLabel ?? `${total} ${unit}`}
      </span>
      {onInStockChange && <label className={s.inStock}><input type="checkbox" checked={inStock} onChange={e => onInStockChange(e.target.checked)} />{english ? "Available now" : "متوفر الآن"}</label>}
      {onSortChange && (
        <select
          className={s.select}
          aria-label={english ? "Sort products" : "ترتيب المنتجات"}
          value={sort}
          onChange={(e) => onSortChange(e.target.value)}
        >
          {(english ? [{id:"popular",label:"Default order"},{id:"newest",label:"Newest"},{id:"price_asc",label:"Price: low to high"},{id:"price_desc",label:"Price: high to low"},{id:"rating",label:"Top rated"}] : OPTIONS).map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>
      )}
    </div>
  );
}
