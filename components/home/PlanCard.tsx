// components/home/PlanCard.tsx
import { Check, X } from "lucide-react";
import { muniraMessageLabel, muniraImageLabel, daftariLabelAr, customDomainLabelAr, publicPlanBadgeAr, publicPlanTaglineAr, type PlanConfig } from "@/components/pricing/plan-types";
import { formatNumber } from "@/lib/format-number";
import { t } from "@/theme";
import { formatPlatformCopy } from "@/lib/brand";
import s from "./plans.module.css";

const productPluralRules = new Intl.PluralRules("ar");

function formatProductLimit(limit: number | null) {
  if (limit === null) return "منتجات غير محدودة";
  if (limit === 0) return "لا يمكن إضافة منتجات";
  if (limit === 2) return "منتجان كحد أقصى";
  const unit = productPluralRules.select(limit) === "few" ? "منتجات" : "منتج";
  return `${formatNumber(limit, "ar")} ${unit} كحد أقصى`;
}

export default function PlanCard({ plan }: { plan: PlanConfig }) {
  const badge = publicPlanBadgeAr(plan);
  const tagline = publicPlanTaglineAr(plan);
  const featured = Boolean(badge);
  const fullName = formatPlatformCopy(plan.nameAr);
  const shortName = fullName.replace(/^\s*بسطة\s+مارت\s+/, "").trim() || fullName;
  const imageLabel = muniraImageLabel(plan);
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
      ok: imageLabel !== "غير متاحة",
      text: imageLabel,
    },
    {
      ok: plan.hasDaftari,
      text: plan.hasDaftari ? daftariLabelAr : "بدون دفاتري",
    },
    { ok: plan.hasCustomDomain === true, text: customDomainLabelAr },
    { ok: plan.hasDiscountCodes === true, text: "أكواد خصم مخصصة" },
  ];

  return (
    <article className={`${s.card} ${featured ? s.featured : ""}`} data-home-reveal>
      {badge && <span className={s.badge}>{formatPlatformCopy(badge)}</span>}

      <h3 className={s.name} style={{ fontFamily: t.typography.fontFamily.display }}>
        {shortName}
      </h3>
      {tagline && <p className={s.tagline}>{formatPlatformCopy(tagline)}</p>}

      <p className={s.price}>
        {plan.priceMonthly === 0 ? (
          <span className={s.amount}>مجانًا</span>
        ) : (
          <>
            <span className={s.amount}>{formatNumber(plan.priceMonthly, "ar")}</span>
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

      <a href="/pricing" className={s.cta} aria-label={`اختيار باقة ${shortName}`}>
        {featured ? "البدء الآن" : "اختيار الباقة"}
      </a>
    </article>
  );
}
