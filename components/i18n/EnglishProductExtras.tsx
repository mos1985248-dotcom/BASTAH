"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api-client";
import type { MarketplaceProduct } from "@/components/marketplace/ProductCard";
import { EnglishProductCard } from "./EnglishMarketCards";
import { useProductReviews } from "@/components/product/useProductReviews";
import ProductReviewCard from "@/components/product/ProductReviewCard";
import ReviewsSummary from "@/components/store/ReviewsSummary";
import GuestCheckoutDialog from "@/components/product/GuestCheckoutDialog";
import s from "@/app/en/english.module.css";
import reviewsCss from "@/components/store/reviews.module.css";

export default function EnglishProductExtras({ productId, storeId, category }: { productId: string; storeId: string; category?: string }) {
  const [items, setItems] = useState<MarketplaceProduct[]>([]);
  const [reviewPhoto, setReviewPhoto] = useState<string | null>(null);
  const { meta, reviews, loading, hasMore, loadMore, error, retry } = useProductReviews(productId);
  useEffect(() => {
    let active = true;
    const query: Record<string,string> = category ? { category } : { storeId };
    const params = new URLSearchParams({ ...query, locale: "en", limit: "9", sort: "popular" });
    api.get<{ products: MarketplaceProduct[] }>("/api/products?" + params)
      .then(({ products }) => { if (active) setItems(products.filter(item => item.id !== productId).slice(0, 8)); })
      .catch(() => { if (active) setItems([]); });
    return () => { active = false; };
  }, [productId, storeId, category]);
  return (
    <>
      <section className={s.card} aria-labelledby="english-product-reviews">
        <h2 id="english-product-reviews">Customer reviews</h2>
        {error && <p role="alert">We couldn’t load reviews. <button type="button" onClick={retry}>Try again</button></p>}
        {loading && !reviews.length ? <p role="status">Loading reviews…</p> : !error && !reviews.length ? <p>No published reviews yet.</p> : reviews.length > 0 && (
          <div className={reviewsCss.layout}>
            {meta && <ReviewsSummary avg={meta.avgRating} total={meta.totalReviews} distribution={meta.distribution} english />}
            <ul className={reviewsCss.list}>{reviews.map(review => (
              <ProductReviewCard english key={review.id} review={review} onOpenImage={setReviewPhoto} />
            ))}</ul>
          </div>
        )}
        {hasMore && !error && <button type="button" onClick={loadMore} disabled={loading}>{loading ? "Loading…" : "Show more reviews"}</button>}
        {reviewPhoto && <GuestCheckoutDialog english label="Customer review photo" onClose={() => setReviewPhoto(null)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={reviewPhoto} alt="Photo shared with a customer review" style={{ display: "block", width: "100%", height: "auto" }} />
        </GuestCheckoutDialog>}
      </section>
      {items.length > 0 && <section aria-labelledby="english-related-products">
        <div className={s.heading}><h2 id="english-related-products">You may also like</h2></div>
        <div className={s.ticketGrid}>{items.map(item => <EnglishProductCard key={item.id} product={item} />)}</div>
      </section>}
    </>
  );
}
