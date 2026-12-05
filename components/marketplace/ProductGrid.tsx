// components/marketplace/ProductGrid.tsx
import { AlertTriangle } from "lucide-react";
import { uiVars } from "@/components/ui/vars";
import EmptyState from "@/components/ui/EmptyState";
import Skeleton from "@/components/ui/Skeleton";
import { useFavorites } from "@/hooks/useFavorites";
import ProductCard, { MarketplaceProduct } from "./ProductCard";
import card from "./card.module.css";
import s from "./market.module.css";

export default function ProductGrid({
  products,
  english = false,
  inStock = false,
  loading,
  error,
  onRetry,
}: {
  products: MarketplaceProduct[];
  english?: boolean;
  inStock?: boolean;
  loading: boolean;
  error: string;
  onRetry?: () => void;
}) {
  const { favoriteIds, toggleFavorite } = useFavorites(english ? "/en/login?redirect=%2Fen%2Fmarketplace" : undefined);
  if (loading) {
    return (
      <div className={s.grid} style={uiVars} aria-busy="true">
        {Array.from({ length: 8 }, (_, i) => (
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
  if (error) {
    return (
      <div className={s.notice} style={uiVars} role="alert">
        <AlertTriangle size={26} strokeWidth={1.8} aria-hidden="true" />
        <p>{english ? "Unable to load products." : error}</p>
        {onRetry && (
          <button type="button" className={s.retry} onClick={onRetry}>
            {english ? "Try again" : "إعادة المحاولة"}
          </button>
        )}
      </div>
    );
  }
  if (products.length === 0) {
    return (
      <EmptyState title={inStock ? (english ? "No products are in stock right now" : "ما فيه منتجات متوفرة حاليًا") : (english ? "No products found" : "لا توجد منتجات حالياً")} description={english ? "Try a different category, city or search term." : "جرّب تغيير القسم أو كلمة البحث."} />
    );
  }
  return (
    <div className={s.grid} style={uiVars}>
      {products.map((p) => (
        <ProductCard key={p.id} product={p} english={english} isFavorite={favoriteIds.has(p.id)} onToggleFavorite={toggleFavorite} />
      ))}
    </div>
  );
}
