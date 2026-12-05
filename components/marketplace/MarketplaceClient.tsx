// components/marketplace/MarketplaceClient.tsx
"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { t } from "@/theme";
import { api } from "@/lib/api-client";
import { uiVars } from "@/components/ui/vars";
import SiteShell from "@/components/layout/SiteShell";
import type { HomeStore } from "@/components/home/StoreCard";
import MarketplaceHero from "./MarketplaceHero";
import MarketControls, { type MarketView } from "./MarketControls";
import SortBar from "./SortBar";
import { arabicStallCount } from "./store-count";
import ProductGrid from "./ProductGrid";
import StoreGrid from "./StoreGrid";
import WalkwayHeading from "./WalkwayHeading";
import Pagination from "./Pagination";
import type { MarketplaceProduct } from "./ProductCard";
import { useMarketData } from "./useMarketData";
import s from "./market.module.css";

export default function MarketplaceClient({ english = false }: { english?: boolean } = {}) {
  return (
    <Suspense fallback={null}>
      <MarketplaceContent english={english} />
    </Suspense>
  );
}

function MarketplaceContent({ english }: { english: boolean }) {
  const searchParams = useSearchParams();
  const [view, setView] = useState<MarketView>(searchParams.get("view") === "stores" ? "stores" : "products");
  const [search, setSearch] = useState((searchParams.get("search") ?? "").slice(0,100));
  const [term, setTerm] = useState(search); // البحث المعتمد: بعد توقّف الكتابة أو عند الإرسال
  const [category, setCategory] = useState(searchParams.get("category") ?? "");
  const [inStock, setInStock] = useState(false);
  const [sort, setSort] = useState("popular");
  const [city, setCity] = useState(searchParams.get("city") ?? "");
  const [cities, setCities] = useState<string[]>([]);
  const [citiesError, setCitiesError] = useState(false);
  useEffect(() => {
    let active = true;
    api.get<{ cities: string[] }>("/api/stores/cities").then(d => { if (active) setCities(d.cities); }).catch(() => { if (active) setCitiesError(true); });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    setView(searchParams.get("view") === "stores" ? "stores" : "products");
    const query = (searchParams.get("search") ?? "").slice(0,100);
    setSearch(query); setTerm(query);
    setCategory(searchParams.get("category") ?? "");
    setCity(searchParams.get("city") ?? "");
  }, [searchParams]);

  useEffect(() => {
    const id = setTimeout(() => setTerm(search), 350);
    return () => clearTimeout(id);
  }, [search]);

  const filters = { ...(term ? { search: term } : {}), ...(category ? { category } : {}), ...(city ? { city } : {}) };
  const products = useMarketData<MarketplaceProduct>("products", { sort, availability: inStock ? "in_stock" : "first", ...filters, ...(english ? { locale: "en" } : {}) }, view === "products");
  const stores = useMarketData<HomeStore>("stores", { limit: "12", ...filters, ...(english ? { locale: "en" } : {}) }, view === "stores");
  const active = view === "products" ? products : stores;

  const content = (
      <div data-marketplace={english ? "en" : "ar"} style={{ background: t.colors.heritage.sand }}>
        <MarketplaceHero english={english} search={search} onSearchChange={setSearch} onSubmit={() => setTerm(search)} />

        <div className={s.page} style={{ ...uiVars, maxWidth: t.layout.containerMaxWidth }}>
          <MarketControls english={english} view={view} onViewChange={setView} category={category} onCategoryChange={setCategory} city={city} cities={cities} citiesError={citiesError} onCityChange={setCity} />

          {view === "products" ? (
            <>
              <SortBar total={products.pagination.total} english={english} unit={english ? (products.pagination.total === 1 ? "product" : "products") : "منتج"} sort={sort} onSortChange={setSort} inStock={inStock} onInStockChange={setInStock} />
              <ProductGrid english={english} products={products.items} inStock={inStock} loading={products.loading} error={products.error} onRetry={() => products.load(1)} />
            </>
          ) : (
            <section id="stores" data-market-walkway="" aria-labelledby="market-stores-heading" className={s.storesSection}>
              <WalkwayHeading english={english} id="market-stores-heading" titleClassName={s.storesTitle} />
              <SortBar total={stores.pagination.total} english={english} unit={stores.pagination.total === 1 ? "stall" : "stalls"} countLabel={english ? undefined : arabicStallCount(stores.pagination.total)} />
              <StoreGrid english={english} stores={stores.items} loading={stores.loading} error={stores.error} onRetry={() => stores.load(1)} />
            </section>
          )}

          <Pagination english={english} page={active.pagination.page} pages={active.pagination.pages} onChange={active.load} />
        </div>
      </div>
  );
  return english ? content : <SiteShell marketplaceHeader>{content}</SiteShell>;
}
