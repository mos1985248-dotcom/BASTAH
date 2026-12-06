import { formatNumber } from "@/lib/format-number";
import type { PlanConfig } from "@/components/pricing/plan-types";

const names: Record<string, string> = {
  "بداية": "Beginning",
  "نمو": "Growth",
  "انطلاق": "Launch",
  "ازدهار": "Prosperity",
  "أزهار": "Blossoms",
};

const defaultNames: Record<PlanConfig["plan"], string> = {
  FREE: "Beginning", STARTER: "Growth", GROWTH: "Launch", PRO: "Prosperity",
};

const taglines: Record<string, string> = {
  "خطوتك الأولى للسوق": "Your first step into the market",
  "خل بسطتك تكبر": "Help your stall grow",
  "وسع حضورك في السوق": "Expand your presence in the market",
  "انطلق نحو آفاق أكبر": "Reach new horizons",
};

const clean = (text: string) => text.normalize("NFC").replace(/[\u064B-\u065F\u0670]/g, "").trim();
const sar = (value: number) => formatNumber(value, "en", { maximumFractionDigits: 2 });
const count = (value: number, singular: string) => `${sar(value)} ${value === 1 ? singular : singular + "s"}`;

export function englishPlanCard(plan: PlanConfig) {
  const arabicName = clean(plan.nameAr).replace(/^بسطة(?:\s+مارت)?\s+/, "");
  const translatedName = names[arabicName] ?? names[arabicName.replace(/^ال/, "")];
  const name = translatedName ?? defaultNames[plan.plan] ?? "Seller plan";
  const tagline = plan.taglineAr ? taglines[clean(plan.taglineAr)] : undefined;
  const badge = plan.badgeAr?.includes("الأكثر شعبية") ? "Most popular" : undefined;
  const monthly = plan.priceMonthly === 0 ? "Free" : `SAR ${sar(plan.priceMonthly)} / month`;
  const annual = plan.priceYearly > 0 ? `SAR ${sar(plan.priceYearly)} billed yearly` : undefined;
  const products = plan.maxProducts === null ? "Unlimited products"
    : plan.maxProducts === 0 ? "No product listings" : `Up to ${count(plan.maxProducts, "product")}`;
  const trial = plan.muniraTrialMessages ?? 0;
  const messages = plan.muniraMonthlyMessages ?? 0;
  const images = plan.muniraMonthlyImages ?? 0;
  return {
    name, tagline, badge, monthly, annual,
    features: [
      products,
      trial > 0 ? `Munira: ${count(trial, "trial message")}`
        : messages > 0 ? `Munira: ${count(messages, "message")} per month` : "Munira messaging not included",
      plan.plan === "FREE" ? "3 one-time trial images (coming soon)"
        : images > 0 ? `${count(images, "image")} per month (coming soon)` : "Munira image generation not included",
      plan.hasDaftari ? "Daftari bookkeeping included" : "Daftari not included",
      plan.hasCustomDomain ? "Custom stall domain" : "Custom domain not included",
      plan.hasDiscountCodes ? "Custom discount codes" : "Discount codes not included",
      ...(plan.hasPaymentGateway ? ["Integrated payment gateway"] : []),
      ...(plan.hasFeaturedListing ? ["Featured marketplace listing"] : []),
      ...(plan.hasVerifiedBadge ? ["Verified stall badge"] : []),
      ...(plan.hasPrioritySearch ? ["Priority in search results"] : []),
      ...(plan.hasPrioritySupport ? ["Priority support"] : []),
    ],
  };
}
