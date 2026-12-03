// components/store/StoreReviewsSection.tsx
// المعدّل والتوزيع والمراجعات حقيقية فقط؛ عند غيابها تظهر حالة فارغة صادقة.
"use client";
import { t } from "@/theme";
import { uiVars } from "@/components/ui/vars";
import EmptyState from "@/components/ui/EmptyState";
import Skeleton from "@/components/ui/Skeleton";
import ReviewCard from "./ReviewCard";
import ReviewsSummary from "./ReviewsSummary";
import { useStoreReviews } from "./useStoreReviews";
import type { StoreDetail } from "./types";
import sec from "./sections.module.css";
import s from "./reviews.module.css";

export default function StoreReviewsSection({ store, english = false }: { store: StoreDetail; english?: boolean }) {
  const { data, reviews, loading, page, hasMore, loadMore } = useStoreReviews(store.slug);
  const avg = data?.avgRating ?? store.avgRating;
  const total = data?.totalReviews ?? store.totalReviews;
  const firstLoad = loading && page === 1;

  return (
    <section
      aria-label={english ? "Customer reviews" : "مراجعة عملاء بسطتنا"}
      className={sec.section}
      style={{ ...uiVars, maxWidth: t.layout.containerMaxWidth }}
    >
      <div className={sec.head}>
        {total > 0 && <p className={sec.kicker}>{total} {english ? (total === 1 ? "review" : "reviews") : "مراجعة"}</p>}
        <h2 className={sec.title} style={{ fontFamily: t.typography.fontFamily.display }}>{english ? "Customer reviews" : "مراجعة عملاء بسطتنا"}</h2>
        <p className={sec.sub}>{english ? "Reviews from buyers after receiving their orders." : "تقييمات المشترين بعد استلام طلباتهم"}</p>
      </div>

      {firstLoad ? (
        <Skeleton height={260} radius="28px" />
      ) : reviews.length === 0 ? (
        <div className={s.emptyState}>
          <EmptyState
            title={english ? "No published reviews yet" : "لا توجد مراجعات معتمدة بعد"}
            description={english ? "After your order arrives, you can share your experience." : "بعد استلام طلبك، شارك تجربتك مع أهل البسطة."}
          />
        </div>
      ) : (
        <div className={s.layout}>
          <ReviewsSummary avg={avg} total={total} distribution={data?.distribution} english={english} />
          <ul className={s.list}>
            {reviews.map((r) => (
              <ReviewCard key={r.id} review={r} english={english} />
            ))}
            {hasMore && (
              <li style={{ display: "flex", justifyContent: "center", listStyle: "none" }}>
                <button type="button" className={s.more} onClick={loadMore} disabled={loading}>
                  {english ? (loading ? "Loading…" : "Show more") : loading ? "جاري التحميل..." : "عرض المزيد"}
                </button>
              </li>
            )}
          </ul>
        </div>
      )}
    </section>
  );
}
