import { unstable_cache } from "next/cache";
import { connection } from "next/server";
import { listPublicCategories } from "@/lib/public-category-list";
import { listPublicPlans } from "@/lib/public-plan-list";
import { readStoreFirstPage, visiblePublicStores, withEnglishBios } from "@/lib/public-store-list";
import type { PlanConfig } from "@/components/pricing/plan-types";

const cachedCategories = unstable_cache(listPublicCategories, ["homepage-categories-v1"], { revalidate: 60 });
const reportLevels = ["NONE", "BASIC", "MONTHLY", "ADVANCED", "FULL"] as const;
const cachedPlans = unstable_cache(async (): Promise<PlanConfig[]> => {
  const rows = await listPublicPlans();
  return rows.map(({ plan, nameAr, taglineAr, badgeAr, priceMonthly, priceYearly, maxProducts,
    hasDaftari, hasAIFeatures, muniraTrialMessages, muniraMonthlyMessages, muniraMonthlyImages,
    featuresAr, maxOrders, storageGB, hasCustomDomain, hasPaymentGateway, hasRemoveBranding,
    hasDiscountCodes, hasFeaturedListing, hasVerifiedBadge, hasPrioritySearch, reportsLevel,
    hasChatSupport, hasPrioritySupport }) => ({
    plan, nameAr, taglineAr, badgeAr, priceMonthly, priceYearly, maxProducts,
    hasDaftari, hasAIFeatures, muniraTrialMessages, muniraMonthlyMessages, muniraMonthlyImages,
    featuresAr, maxOrders, storageGB, hasCustomDomain, hasPaymentGateway, hasRemoveBranding,
    hasDiscountCodes, hasFeaturedListing, hasVerifiedBadge, hasPrioritySearch,
    reportsLevel: reportLevels.find(level => level === reportsLevel), hasChatSupport, hasPrioritySupport,
  }));
}, ["public-page-plans-v1"], { revalidate: 30 });

async function readPublicPageData<T>(label: string, read: () => Promise<T>): Promise<T | null> {
  // Keep database reads out of the build, including protected previews without database credentials.
  await connection();
  try {
    return await read();
  } catch {
    console.error(`[public-page-data] Unable to read ${label}`);
    return null;
  }
}

export const getPageCategories = () => readPublicPageData("categories", cachedCategories);
export const getPagePlans = () => readPublicPageData("plans", cachedPlans);
export const getPageStalls = (locale: "ar" | "en") => readPublicPageData("stalls", async () => {
  const { stores } = await readStoreFirstPage(visiblePublicStores(), 1, 5);
  // Public translation cache lookup runs outside Next's data cache.
  const cards: Array<(typeof stores)[number] & { shortDescEn?: string | null }> = locale === "en" ? await withEnglishBios(stores) : stores;
  return cards.map(({ id, slug, nameAr, nameEn, logo, coverImage, shortDesc, shortDescEn, city, isVerified, avgRating, totalReviews }) =>
    ({ id, slug, nameAr, nameEn, logo, coverImage, shortDesc, shortDescEn, city: city ?? "", isVerified, avgRating, totalReviews }));
});
