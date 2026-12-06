import { bilingualMetadata, pageDescription, unpublishedMetadata } from "@/lib/share-metadata";
import { qualifiedShareImage } from "@/lib/share-image-source";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import StoreHero from "@/components/store/StoreHero";
import StoreProductsSection from "@/components/store/StoreProductsSection";
import StoreStoryAndBadges from "@/components/store/StoreStoryAndBadges";
import StoreAchievements from "@/components/store/StoreAchievements";
import StoreReviewsSection from "@/components/store/StoreReviewsSection";
import StoreClosingBanner from "@/components/store/StoreClosingBanner";
import type { StoreDetail } from "@/components/store/types";
import { displayStoreName } from "@/lib/i18n/store-name-en";
import { storeRouteSlug } from "@/lib/i18n/store-route-slug";
import { translatePublicCatalogFields } from "@/lib/i18n/public-catalog-translation";
import { prisma } from "@/lib/prisma";
import { GOOD_STANDING_STATUSES } from "@/lib/subscription-limits";
import s from "../../english.module.css";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

const readPublicStore = cache(async (slug: string) =>
  prisma.store.findFirst({
    // Match the public marketplace listing criteria. This fix does not expand
    // product visibility, store eligibility, or any checkout permissions.
    where: { slug, status: "ACTIVE", subscription: { status: { in: GOOD_STANDING_STATUSES } } },
    select: {
      id: true,
      slug: true,
      isDemo: true,
      nameAr: true,
      nameEn: true,
      city: true,
      shortDesc: true,
      description: true,
      coverImage: true,
      isVerified: true,
      pickupEnabled: true,
      whatsapp: true,
      avgRating: true,
      totalReviews: true,
      logo: true, bannerImages: true, instagram: true, region: true, isFeatured: true,
      totalProducts: true, totalOrders: true, totalFollowers: true, createdAt: true,
      subscription: { select: { plan: true } },
      publicInfo: { select: {
        licenseNumber: true, workingHours: true, responseTimeHours: true,
        returnPolicyDays: true, shippingCoverage: true, deliveryPartner: true, paymentMethods: true,
        storyAr: true, storyEn: true, storyTags: true, videoUrl: true, satisfactionRate: true,
        completedOrders: true, prepTimeDays: true, responseSpeed: true, yearsActive: true,
      } },
      sections: { where: { products: { some: { status: "ACTIVE" } } },
        orderBy: [{ position: "asc" }, { id: "asc" }], select: { id: true, name: true } },
    },
  }),
);

async function storeForRoute(params: Props["params"]) {
  const slug = storeRouteSlug((await params).slug);
  return slug ? readPublicStore(slug) : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const store = await storeForRoute(params);
  if (!store) return unpublishedMetadata("en");
  const name = displayStoreName(store);
  return bilingualMetadata("en", "/store/" + encodeURIComponent(store.slug), {
    title: name,
    description: pageDescription(store.shortDesc && !/\p{Script=Arabic}/u.test(store.shortDesc) ? store.shortDesc : null,
      `Meet ${name}, one of the local stalls on Bastah Mart. Discover its products and the story behind the stall.`),
    image: qualifiedShareImage("stall", store.slug, [store.coverImage, store.logo]),
  });
}

export default async function Page({ params }: Props) {
  const store = await storeForRoute(params);
  if (!store) notFound();

  const originalStory = store.publicInfo?.storyAr?.trim() || store.description?.trim() || null;
  const authoredStory = store.publicInfo?.storyEn?.trim() || null;
  const [localized] = await translatePublicCatalogFields("stall", [{
    bio: { ar: store.shortDesc, en: null },
    story: { ar: originalStory, en: authoredStory },
  }], 1400);
  const localizedStory = authoredStory || (localized?.story &&
    (localized.story !== originalStory || !/\p{Script=Arabic}/u.test(localized.story)) ? localized.story : null);
  const detail: StoreDetail = {
    ...store,
    shortDesc: localized?.bio || store.shortDesc,
    createdAt: store.createdAt.toISOString(),
  };
  return (
    <div data-english-stall>
      <div className={s.wrap} style={{ paddingBlock: 12 }}>
        <a href="/en/marketplace?view=stores">← Back to the Souk</a>
      </div>
      <StoreHero store={detail} english />
      <StoreProductsSection storeId={detail.id} sections={detail.sections} english
        loginHref={`/en/login?redirect=${encodeURIComponent(`/en/store/${encodeURIComponent(detail.slug)}`)}`} />
      <StoreStoryAndBadges store={detail} english localizedStory={localizedStory} />
      <StoreAchievements store={detail} english />
      <StoreReviewsSection store={detail} english />
      <StoreClosingBanner store={detail} english />
    </div>
  );
}
