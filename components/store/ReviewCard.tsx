// components/store/ReviewCard.tsx
import { timeAgoAr } from "@/lib/store-helpers";
import StarRow from "./StarRow";
import type { StoreReview } from "./types";
import s from "./reviews.module.css";

export default function ReviewCard({ review, english = false }: { review: StoreReview; english?: boolean }) {
  const { user } = review;
  return (
    <li className={s.review}>
      <div className={s.reviewHead}>
        <span className={s.avatar} style={user.avatar ? { backgroundImage: `url(${user.avatar})` } : undefined} aria-hidden="true">
          {!user.avatar && user.name.trim().charAt(0)}
        </span>
        <div className={s.who}>
          <span className={s.name}>{user.name}</span>
          <span className={s.when}>{english ? new Date(review.createdAt).toLocaleDateString("en-GB", { timeZone:"Asia/Riyadh" }) : timeAgoAr(review.createdAt)}</span>
        </div>
        <span className={s["stars-sm"]}>
          <StarRow rating={review.rating} english={english} />
        </span>
      </div>
      {review.comment && <p className={s.comment} dir="auto">{review.comment}</p>}
      {review.product && <p className={s.about}>{english ? "Product: " : "عن المنتج: "}<bdi>{english ? review.product.nameEn?.trim() || review.product.nameAr : review.product.nameAr}</bdi></p>}
      {review.sellerReply && (
        <div className={s.reply}>
          <span className={s.replyLabel}>{english ? "Seller’s reply" : "رد أهل البسطة"}</span>
          <p className={s.replyText} dir="auto">{review.sellerReply}</p>
        </div>
      )}
    </li>
  );
}
