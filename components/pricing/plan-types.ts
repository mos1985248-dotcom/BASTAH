// components/pricing/plan-types.ts
// يطابق حرفياً حقول SubscriptionPlanConfig التي يرجعها GET /api/subscription/plans.
// الحقول بعد featuresAr يرجعها الـAPI كلها (findMany بلا select) وتُستعمل في جدول المقارنة؛
// جُعلت اختيارية حتى لا يتأثر من يبني PlanConfig يدوياً (مثل بطاقات الرئيسية).

import { formatCount } from "../../lib/i18n/format";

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
  return trial > 0 ? `${formatCount(trial, "message")} ضمن التجربة لمرة واحدة` : monthly > 0 ? `${formatCount(monthly, "message")} شهريًا` : "غير متاحة";
}

export function muniraImageLabel(plan: PlanConfig): string {
  // Free image trial is planned, not yet enabled. Do not advertise it as live.
  if (plan.plan === "FREE") return `${formatCount(3, "image")} ضمن التجربة لمرة واحدة (قريبًا)`;
  const monthly = plan.muniraMonthlyImages ?? 0;
  return monthly > 0 ? `${formatCount(monthly, "image")} شهريًا (قريبًا)` : "غير متاحة";
}
