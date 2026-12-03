// components/marketplace/MarketControls.tsx
// تبويب «المنتجات | البسطات» + فلتر الأقسام (الوجهة الفعلية لرابط /marketplace#categories).
import { useMarketCategories } from "@/components/categories/useMarketCategories";
import { displayCategory, displayCity } from "@/lib/i18n/catalog-en";
import s from "./market.module.css";
import Skeleton from "@/components/ui/Skeleton";

export type MarketView = "products" | "stores";

export default function MarketControls({
  view,
  english = false,
  onViewChange,
  category,
  onCategoryChange,
  city, cities, citiesError, onCityChange,
}: {
  view: MarketView;
  english?: boolean;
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
    { id: "products", label: english ? "Products" : "المنتجات" },
    { id: "stores", label: english ? "Stall walkway" : "ممشى البسطات" },
  ];
  return (
    <div className={s.controls} id="categories" data-munira-clear="">
      <div className={s.tabs} role="tablist" aria-label={english ? "Souk view" : "عرض السوق"}>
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
        <label htmlFor="market-city">{english ? "City" : "المدينة"}</label>
        <select id="market-city" className={s.select} value={city} onChange={e => onCityChange(e.target.value)}>
          <option value="">{english ? "All cities" : "كل المدن"}</option>
          {[...new Set([...cities, ...(city ? [city] : [])])].map(name => <option key={name} value={name}>{english ? displayCity(name) : name}</option>)}
        </select>
        {citiesError && <span role="status">{english ? "Could not load cities." : "تعذّر تحميل المدن"}</span>}
        {(city || category) && <button type="button" className={s.resetFilters} onClick={() => { onCityChange(""); onCategoryChange(""); }}>{english ? "Clear filters" : "مسح التصفيات"}</button>}
      </div>
      {error && !loading && <span role="alert">{english ? "Could not load categories." : "تعذّر تحميل الفئات."} <button type="button" onClick={reload}>{english ? "Try again" : "إعادة المحاولة"}</button></span>}
      <div className={s.chips} role="group" aria-label={english ? "Categories" : "الفئات"} aria-busy={loading}>
        {loading ? Array.from({length: 4}, (_, i) => <span key={i} aria-hidden="true"><Skeleton width={82} height={34} radius="999px" /></span>) : [["", english ? "All" : "الكل"], ...categories.map(item => [item.slug, english ? displayCategory(item) : item.nameAr])].map(([slug, label]) => (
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
