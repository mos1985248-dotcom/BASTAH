// components/store/StoreProductsSection.tsx
"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api-client";
import { t } from "@/theme";
import { uiVars } from "@/components/ui/vars";
import { useFavorites } from "@/hooks/useFavorites";
import type { MarketplaceProduct } from "@/components/marketplace/ProductCard";
import EmptyState from "@/components/ui/EmptyState";
import Skeleton from "@/components/ui/Skeleton";
import card from "@/components/marketplace/card.module.css";
import StoreProductRow from "./StoreProductRow";
import s from "./sections.module.css";

interface Section {
  id: string;
  name: string;
}

export default function StoreProductsSection({ storeId, sections = [], english = false, loginHref }: { storeId: string; sections?: Section[]; english?: boolean; loginHref?: string }) {
  const [selection, setSelection] = useState("");
  const [inStock, setInStock] = useState(false);
  const availability = inStock ? "in_stock" : "first";
  const { favoriteIds, toggleFavorite } = useFavorites(loginHref);

  return (
    <section id="products" data-munira-clear aria-label={english ? "Products from this stall" : "من بسطتنا"} className={s.section}
      style={{ ...uiVars, maxWidth: t.layout.containerMaxWidth }}>
      <div className={s.head}>
        <h2 className={s.title} style={{ fontFamily: t.typography.fontFamily.display }}>{english ? "Products from this stall" : "من بسطتنا"}</h2>
      </div>
      <button type="button" className={s.sectionFilter} aria-pressed={inStock} onClick={() => setInStock(value => !value)}>{english ? "Available now" : "متوفر الآن"}</button>
      {sections.length > 0 ? (
        <>
          <div className={s.sectionFilters} role="group" aria-label={english ? "Stall collections" : "أقسام البسطة"}>
            {[{ id: "", name: english ? "All products" : "الكل" }, ...sections].map((section) => (
              <button key={section.id} type="button" className={s.sectionFilter}
                aria-pressed={selection === section.id} onClick={() => setSelection(section.id)}>
                {section.id ? <bdi>{section.name}</bdi> : section.name}
              </button>
            ))}
          </div>
          <SectionProducts key={selection + availability} availability={availability} english={english} storeId={storeId} sectionId={selection}
            title={sections.find((section) => section.id === selection)?.name ?? (english ? "All products" : "كل ما في البسطة")}
            favoriteIds={favoriteIds} onToggleFavorite={toggleFavorite} />
        </>
      ) : (
        <div className={s.rows}>
          <FeaturedProducts key={availability} availability={availability} english={english} storeId={storeId} favoriteIds={favoriteIds} onToggleFavorite={toggleFavorite} />
          {english && <details><summary>Browse the full catalogue</summary>
            <SectionProducts key={availability} availability={availability} storeId={storeId} sectionId="" title="All products" english
              favoriteIds={favoriteIds} onToggleFavorite={toggleFavorite} />
          </details>}
        </div>
      )}
    </section>
  );
}

interface ProductListProps {
  storeId: string;
  availability: "first" | "in_stock";
  english?: boolean;
  favoriteIds: Set<string>;
  onToggleFavorite: (id: string) => void;
}

function FeaturedProducts({ storeId, availability, favoriteIds, onToggleFavorite, english = false }: ProductListProps) {
  const [bestSellers, setBestSellers] = useState<MarketplaceProduct[]>([]);
  const [newest, setNewest] = useState<MarketplaceProduct[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get<{ products: MarketplaceProduct[] }>(`/api/products?storeId=${storeId}&sort=popular&limit=8&availability=${availability}${english ? "&locale=en" : ""}`),
      api.get<{ products: MarketplaceProduct[] }>(`/api/products?storeId=${storeId}&sort=newest&limit=8&availability=${availability}${english ? "&locale=en" : ""}`),
    ])
      .then(([pop, recent]) => {
        if (!active) return;
        setBestSellers(pop.products);
        setNewest(recent.products);
      })
      .catch(() => {
        if (!active) return;
        setBestSellers([]);
        setNewest([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [storeId, english, availability]);

  const empty = !loading && bestSellers.length === 0 && newest.length === 0;

  return (
    <div aria-busy={loading}>
      {loading && <ProductsSkeleton />}

      {empty && <EmptyState title={availability === "in_stock" ? (english ? "No products are in stock right now" : "ما فيه منتجات متوفرة حاليًا") : (english ? "No products are on display yet" : "لا توجد منتجات معروضة في البسطة بعد")} description={english ? "Follow this stall to keep up with what’s new." : "تابع البسطة ليصلك جديدها."} />}

      {!loading && !empty && (
        <div className={s.rows}>
          <StoreProductRow
            title={english ? "Most popular" : "الأكثر طلبًا من بسطتنا"}
            subtitle={english ? "Picked by visitors to this stall" : "اختيارات زوّار البسطة"}
            products={bestSellers}
            english={english}
            rankBadgeFirst={(bestSellers[0]?.quantity ?? 0) > 0 && (bestSellers[0]?.totalSold ?? 0) > 0 ? (english ? "Bestseller" : "الأكثر مبيعًا") : undefined}
            favoriteIds={favoriteIds}
            onToggleFavorite={onToggleFavorite}
          />
          <StoreProductRow
            title={english ? "New at the stall" : "جديد البسطة"}
            subtitle={english ? "Recently added to this stall" : "ما أضفناه حديثًا إلى بسطتنا"}
            products={newest}
            english={english}
            favoriteIds={favoriteIds}
            onToggleFavorite={onToggleFavorite}
          />
        </div>
      )}
    </div>
  );
}

function ProductsSkeleton() {
  return (
    <div className={s.grid} aria-hidden="true">
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className={card.skeleton}>
          <Skeleton height={200} radius="0" />
          <div className={card.skeletonBody}>
            <Skeleton height={12} width="45%" />
            <Skeleton height={16} />
            <Skeleton height={18} width="35%" />
          </div>
        </div>
      ))}
    </div>
  );
}

function SectionProducts({ storeId, availability, sectionId, title, favoriteIds, onToggleFavorite, english = false }: ProductListProps & {
  sectionId: string;
  title: string;
}) {
  const [page, setPage] = useState(1);
  const [request, setRequest] = useState(0);
  const [result, setResult] = useState<{ products: MarketplaceProduct[]; pagination: { pages: number } } | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    const query = new URLSearchParams({ storeId, availability, sort: "newest", page: String(page), limit: "20" });
    if (english) query.set("locale", "en");
    if (sectionId) query.set("storeSectionId", sectionId);
    api.get<NonNullable<typeof result>>(`/api/products?${query}`)
      .then((data) => { if (active) setResult(data); })
      .catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [page, request, sectionId, storeId, english, availability]);

  function goToPage(next: number) {
    setResult(null);
    setFailed(false);
    setPage(next);
    setRequest((attempt) => attempt + 1);
  }

  const loading = !result && !failed;
  return (
    <div aria-busy={loading}>
      {loading && <ProductsSkeleton />}
      {failed && <div>
        <p role="alert">{english ? "Unable to load stall products." : "تعذّر عرض ما في البسطة."}</p>
        <button type="button" className={s.sectionFilter} onClick={() => goToPage(page)}>{english ? "Try again" : "إعادة المحاولة"}</button>
      </div>}
      {result && (
        <>
          {result.products.length ? <StoreProductRow title={title} products={result.products} english={english}
            favoriteIds={favoriteIds} onToggleFavorite={onToggleFavorite} /> : <EmptyState title={availability === "in_stock" ? (english ? "No products are in stock right now" : "ما فيه منتجات متوفرة حاليًا") : (english ? "No products in this collection yet" : "لا توجد منتجات في هذا القسم حاليًا")} />}
          {(page > 1 || result.pagination.pages > page) && (
            <div className={s.sectionFilters} role="group" aria-label={english ? "Product pages" : "صفحات المنتجات"}>
              <button type="button" className={s.sectionFilter} disabled={page === 1} onClick={() => goToPage(page - 1)}>{english ? "Previous" : "السابق"}</button>
              <button type="button" className={s.sectionFilter} disabled={page >= result.pagination.pages} onClick={() => goToPage(page + 1)}>{english ? "Next" : "التالي"}</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
