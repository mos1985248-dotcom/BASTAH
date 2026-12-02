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
import ProductGrid from "./ProductGrid";
import StoreGrid from "./StoreGrid";
import Pagination from "./Pagination";
import type { MarketplaceProduct } from "./ProductCard";
import { useMarketData } from "./useMarketData";
import s from "./market.module.css";

export default function MarketplaceClient() {
  return (
    <Suspense fallback={null}>
      <MarketplaceContent />
    </Suspense>
  );
}

function MarketplaceContent() {
  const searchParams = useSearchParams();
  const [view, setView] = useState<MarketView>(searchParams.get("view") === "stores" ? "stores" : "products");
  const [search, setSearch] = useState(searchParams.get("search") ?? "");
  const [term, setTerm] = useState(search); // البحث المعتمد: بعد توقّف الكتابة أو عند الإرسال
  const [category, setCategory] = useState(searchParams.get("category") ?? "");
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
    const query = searchParams.get("search") ?? "";
    setSearch(query); setTerm(query);
    setCategory(searchParams.get("category") ?? "");
    setCity(searchParams.get("city") ?? "");
  }, [searchParams]);

  useEffect(() => {
    const id = setTimeout(() => setTerm(search), 350);
    return () => clearTimeout(id);
  }, [search]);

  const filters = { ...(term ? { search: term } : {}), ...(category ? { category } : {}), ...(city ? { city } : {}) };
  const products = useMarketData<MarketplaceProduct>("products", { sort, ...filters }, view === "products");
  const stores = useMarketData<HomeStore>("stores", { limit: "12", ...filters }, view === "stores");
  const active = view === "products" ? products : stores;

  return (
    <SiteShell marketplaceHeader>
      <div style={{ background: t.colors.heritage.sand }}>
        <MarketplaceHero search={search} onSearchChange={setSearch} onSubmit={() => setTerm(search)} />

        <div className={s.page} style={{ ...uiVars, maxWidth: t.layout.containerMaxWidth }}>
          <MarketControls view={view} onViewChange={setView} category={category} onCategoryChange={setCategory} city={city} cities={cities} citiesError={citiesError} onCityChange={setCity} />

          {view === "products" ? (
            <>
              <SortBar total={products.pagination.total} unit="منتج" sort={sort} onSortChange={setSort} />
              <ProductGrid products={products.items} loading={products.loading} error={products.error} onRetry={() => products.load(1)} />
            </>
          ) : (
            <section id="stores" data-market-walkway="" aria-labelledby="market-stores-heading" className={s.storesSection}>
              <div className={s.walkwayHeadingOrnament} aria-hidden="true">
                <svg viewBox="0 0 192 24" fill="none" focusable="false">
                  <path d="M1 13H53L61 5L69 13H77M115 13H123L131 5L139 13H191" className={s.ornamentLine}/>
                  <path d="M53 13L61 21L69 13M123 13L131 21L139 13" className={s.ornamentGold}/>
                  <path d="M82 17V11Q89 4 96 1Q103 4 110 11V17" className={s.ornamentLine}/>
                  <path d="M88 17V12L96 6L104 12V17" className={s.ornamentGold}/>
                  <path d="M96 13L100 17L96 21L92 17Z" className={s.ornamentDiamond}/>
                  <path d="M37 10L40 13L37 16L34 13Z M155 10L158 13L155 16L152 13Z" className={s.ornamentDiamond}/>
                </svg>
              </div>
              <h2 id="market-stores-heading" className={s.storesTitle} style={{ fontFamily: t.typography.fontFamily.display }}>
                ممشى البسطات
              </h2>
              <p className={s.walkwayWelcome}>يا هلا.. مرّ على البسطات وشوف اللي يطيب خاطرك</p>
              <SortBar total={stores.pagination.total} unit="بسطة" />
              <StoreGrid stores={stores.items} loading={stores.loading} error={stores.error} onRetry={() => stores.load(1)} />
            </section>
          )}

          <Pagination page={active.pagination.page} pages={active.pagination.pages} onChange={active.load} />
        </div>
      </div>
    </SiteShell>
  );
}
