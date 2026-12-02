// components/home/PlanCard.tsx
import { Check, X } from "lucide-react";
import { muniraMessageLabel, muniraImageLabel, type PlanConfig } from "@/components/pricing/plan-types";
import { t } from "@/theme";
import { formatPlatformCopy } from "@/lib/brand";
import s from "./plans.module.css";

const productPluralRules = new Intl.PluralRules("ar");

function formatProductLimit(limit: number | null) {
  if (limit === null) return "منتجات غير محدودة";
  if (limit === 0) return "لا يمكن إضافة منتجات";
  if (limit === 2) return "منتجان كحد أقصى";
  const unit = productPluralRules.select(limit) === "few" ? "منتجات" : "منتج";
  return `${limit} ${unit} كحد أقصى`;
}

export default function PlanCard({ plan }: { plan: PlanConfig }) {
  const featured = Boolean(plan.badgeAr);
  const fullName = formatPlatformCopy(plan.nameAr);
  const shortName = fullName.replace(/^\s*بسطة\s+مارت\s+/, "").trim() || fullName;
  const rows = [
    {
      ok: true,
      text: formatProductLimit(plan.maxProducts),
    },
    {
      ok: plan.hasAIFeatures,
      text: `منيرة: ${muniraMessageLabel(plan)}`,
    },
    {
      ok: plan.plan === "FREE" || (plan.muniraMonthlyImages ?? 0) > 0,
      text: muniraImageLabel(plan),
    },
    {
      ok: plan.hasDaftari,
      text: plan.hasDaftari ? "نظام المحاسبة (دفاتري)" : "بدون دفاتري",
    },
    { ok: plan.hasCustomDomain === true, text: "نطاق خاص للبسطـة" },
    { ok: plan.hasDiscountCodes === true, text: "أكواد خصم مخصصة" },
  ];

  return (
    <article className={`${s.card} ${featured ? s.featured : ""}`} data-home-reveal>
      {plan.badgeAr && <span className={s.badge}>{formatPlatformCopy(plan.badgeAr)}</span>}

      <h3 className={s.name} style={{ fontFamily: t.typography.fontFamily.display }}>
        <span className={s.desktopName}>{fullName}</span>
        <span className={s.mobileName}>{shortName}</span>
      </h3>
      {plan.taglineAr && <p className={s.tagline}>{formatPlatformCopy(plan.taglineAr)}</p>}

      <p className={s.price}>
        {plan.priceMonthly === 0 ? (
          <span className={s.amount}>مجانًا</span>
        ) : (
          <>
            <span className={s.amount}>{plan.priceMonthly}</span>
            <span className={s.unit}>ر.س / شهريًا</span>
          </>
        )}
      </p>

      <ul className={s.rows}>
        {rows.map((r) => (
          <li key={r.text} className={r.ok ? s.row : `${s.row} ${s.off}`}>
            {r.ok ? (
              <Check size={18} strokeWidth={2.2} aria-hidden="true" />
            ) : (
              <X size={18} strokeWidth={2} aria-hidden="true" />
            )}
            <span>{r.text}</span>
          </li>
        ))}
      </ul>

      <a href="/pricing" className={s.cta} aria-label={`اختيار باقة ${formatPlatformCopy(plan.nameAr)}`}>
        {featured ? "ابدأ الآن" : "اختيار الباقة"}
      </a>
    </article>
  );
}
