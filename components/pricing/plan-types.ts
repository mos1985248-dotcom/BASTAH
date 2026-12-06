// components/pricing/plan-types.ts
// يطابق حرفياً حقول SubscriptionPlanConfig التي يرجعها GET /api/subscription/plans.
// الحقول بعد featuresAr يرجعها الـAPI كلها (findMany بلا select) وتُستعمل في جدول المقارنة؛
// جُعلت اختيارية حتى لا يتأثر من يبني PlanConfig يدوياً (مثل بطاقات الرئيسية).

import { formatNumber } from "@/lib/format-number";
import { imageGenerationEnabled, imagePlanLimits } from "@/lib/munira/image-policy";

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

export const daftariLabelAr = "دفتر المبيعات والمصاريف";
export const customDomainLabelAr = "عنوان موقع باسم بسطتك";

// Keep existing commercial features, but normalize old marketing wording at display time.
export function publicPlanFeatureAr(label: string): string {
  const text = label.trim();
  if (/^(دومين مخصص|نطاق (?:خاص|مخصص))(?:\s*(?:\.com|للبسط[ـةه]+|للمتجر))?$/u.test(text)) return customDomainLabelAr;
  if (/^نظام المحاسبة(?:\s*\(دفاتري\))?$/u.test(text)) return daftariLabelAr;
  return text;
}

// Quotas are read from the same plan configuration used by the merchant API.
export function muniraMessageLabel(plan: PlanConfig): string {
  const trial = plan.muniraTrialMessages ?? 0;
  const monthly = plan.muniraMonthlyMessages ?? 0;
  return trial > 0 ? `${formatNumber(trial, "ar")} رسائل تجريبية` : monthly > 0 ? `${formatNumber(monthly, "ar")} رسالة شهريًا` : "غير متاحة";
}

export function muniraImageLabel(plan: PlanConfig): string {
  const enabled = imageGenerationEnabled();
  const suffix = enabled ? "" : " عند التفعيل";
  if (plan.plan === "FREE") return `${formatNumber(imagePlanLimits.FREE, "ar")} صور تجريبية${suffix}`;
  const monthly = enabled ? imagePlanLimits[plan.plan] : plan.muniraMonthlyImages ?? 0;
  return monthly > 0 ? `${formatNumber(monthly, "ar")} صورة شهريًا${suffix}` : "غير متاحة";
}

// Display only: legacy plan names can still include either brand prefix.
export function publicPlanNameAr(plan: Pick<PlanConfig, "nameAr" | "plan">): string {
  return plan.nameAr.replace(/[⭐🌟✨★☆✦✧]\uFE0F?/gu, "").trim().replace(/^بسطة(?:\s+مارت)?(?:\s+|$)/u, "").trim()
    || ({ FREE: "بداية", STARTER: "نمو", GROWTH: "انطلاق", PRO: "ازدهار" } as const)[plan.plan];
}

export function publicPlanBadgeAr(plan: Pick<PlanConfig, "plan" | "badgeAr">) {
  if (plan.plan === "GROWTH") return "الأنسب للبداية";
  return plan.badgeAr?.replace(/الأكثر شعبية(?:\s*[⭐🌟✨★☆✦✧]\uFE0F?)?/gu, "الأنسب للبداية").trim() ?? "";
}

export function publicPlanTaglineAr(plan: Pick<PlanConfig, "plan" | "taglineAr">) {
  const neutral: Partial<Record<PlanConfig["plan"], string>> = {
    STARTER: "بسطتك تكبر معنا",
    GROWTH: "حضور أوسع في السوق",
    PRO: "آفاق أكبر لبسطتك",
  };
  return neutral[plan.plan] ?? plan.taglineAr;
}
