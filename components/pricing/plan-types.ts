// components/pricing/plan-types.ts
// يطابق حرفياً حقول SubscriptionPlanConfig التي يرجعها GET /api/subscription/plans.
// الحقول بعد featuresAr يرجعها الـAPI كلها (findMany بلا select) وتُستعمل في جدول المقارنة؛
// جُعلت اختيارية حتى لا يتأثر من يبني PlanConfig يدوياً (مثل بطاقات الرئيسية).

export interface PlanConfig {
  plan: "FREE" | "STARTER" | "GROWTH" | "PRO";
  nameAr: string;
  taglineAr: string | null;
  badgeAr: string | null;
  priceMonthly: number;
  priceYearly: number;
  maxProducts: number | null;
  hasDaftari: boolean;
  hasAIFeatures: boolean;
  muniraTrialMessages?: number;
  muniraMonthlyMessages?: number;
  muniraMonthlyImages?: number;
  featuresAr: string[];
  maxOrders?: number | null;
  storageGB?: number;
  hasCustomDomain?: boolean;
  hasPaymentGateway?: boolean;
  hasRemoveBranding?: boolean;
  hasDiscountCodes?: boolean;
  hasFeaturedListing?: boolean;
  hasVerifiedBadge?: boolean;
  hasPrioritySearch?: boolean;
  reportsLevel?: "NONE" | "BASIC" | "MONTHLY" | "ADVANCED" | "FULL";
  hasChatSupport?: boolean;
  hasPrioritySupport?: boolean;
}

// Quotas are read from the same plan configuration used by the merchant API.
export function muniraMessageLabel(plan: PlanConfig): string {
  const trial = plan.muniraTrialMessages ?? 0;
  const monthly = plan.muniraMonthlyMessages ?? 0;
  return trial > 0 ? `${trial} رسائل تجريبية لمرة واحدة` : monthly > 0 ? `${monthly} رسالة شهريًا` : "غير متاحة";
}

export function muniraImageLabel(plan: PlanConfig): string {
  // Free image trial is planned, not yet enabled. Do not advertise it as live.
  if (plan.plan === "FREE") return "3 صور تجريبية لمرة واحدة (قريبًا)";
  const monthly = plan.muniraMonthlyImages ?? 0;
  return monthly > 0 ? `${monthly} صورة شهريًا (قريبًا)` : "غير متاحة";
}

// Display only: legacy plan names can still include either brand prefix.
export function publicPlanNameAr(plan: Pick<PlanConfig, "nameAr" | "plan">): string {
  return plan.nameAr.replace(/[⭐🌟✨★☆✦✧]\uFE0F?/gu, "").trim().replace(/^بسطة(?:\s+مارت)?(?:\s+|[—–:\-]+|$)/u, "").replace(/^[—–:\-\s]+/u, "").trim()
    || ({ FREE: "بداية", STARTER: "نمو", GROWTH: "انطلاق", PRO: "ازدهار" } as const)[plan.plan];
}
