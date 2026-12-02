// components/marketplace/MarketControls.tsx
// تبويب «المنتجات | البسطات» + فلتر الأقسام (الوجهة الفعلية لرابط /marketplace#categories).
import { useMarketCategories } from "@/components/categories/useMarketCategories";
import s from "./market.module.css";
import Skeleton from "@/components/ui/Skeleton";

export type MarketView = "products" | "stores";

export default function MarketControls({
  view,
  onViewChange,
  category,
  onCategoryChange,
  city, cities, citiesError, onCityChange,
}: {
  view: MarketView;
  onViewChange: (v: MarketView) => void;
  category: string;
  onCategoryChange: (slug: string) => void;
  city: string;
  cities: string[];
  citiesError: boolean;
  onCityChange: (city: string) => void;
}) {
  const { categories, loading, error, reload } = useMarketCategories();
  const tabs: { id: MarketView; label: string }[] = [
    { id: "products", label: "المنتجات" },
    { id: "stores", label: "ممشى البسطات" },
  ];
  return (
    <div className={s.controls} id="categories" data-munira-clear="">
      <div className={s.tabs} role="tablist" aria-label="عرض السوق">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={view === tab.id}
            className={`${s.tab} ${view === tab.id ? s.tabOn : ""}`}
            onClick={() => onViewChange(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className={s.cityFilter}>
        <label htmlFor="market-city">المدينة</label>
        <select id="market-city" className={s.select} value={city} onChange={e => onCityChange(e.target.value)}>
          <option value="">كل المدن</option>
          {[...new Set([...cities, ...(city ? [city] : [])])].map(name => <option key={name} value={name}>{name}</option>)}
        </select>
        {citiesError && <span role="status">تعذّر تحميل المدن</span>}
        {(city || category) && <button type="button" className={s.resetFilters} onClick={() => { onCityChange(""); onCategoryChange(""); }}>مسح التصفيات</button>}
      </div>
      {error && !loading && <span role="alert">تعذّر تحميل الفئات. <button type="button" onClick={reload}>إعادة المحاولة</button></span>}
      <div className={s.chips} role="group" aria-label="الفئات" aria-busy={loading}>
        {loading ? Array.from({length: 4}, (_, i) => <span key={i} aria-hidden="true"><Skeleton width={82} height={34} radius="999px" /></span>) : [["", "الكل"], ...categories.map(item => [item.slug, item.nameAr])].map(([slug, label]) => (
          <button
            key={slug || "all"}
            type="button"
            aria-pressed={category === slug}
            className={`${s.chip} ${category === slug ? s.chipOn : ""}`}
            onClick={() => onCategoryChange(slug)}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
