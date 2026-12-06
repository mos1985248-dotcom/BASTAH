import type { Prisma } from "@prisma/client";
import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { GOOD_STANDING_STATUSES } from "@/lib/subscription-limits";
import { englishStallDescription, reviewedEnglishStallBio } from "@/lib/i18n/store-bio-en";
import { translatePublicCatalogFields } from "@/lib/i18n/public-catalog-translation";

export function visiblePublicStores(): Prisma.StoreWhereInput {
  return { status: "ACTIVE", subscription: { status: { in: GOOD_STANDING_STATUSES } } };
}

export async function listPublicStores(where: Prisma.StoreWhereInput, page: number, limit: number) {
  const [stores, total] = await Promise.all([
    prisma.store.findMany({
      where,
      select: {
        id: true,
        nameAr: true,
        nameEn: true,
        slug: true,
        isDemo: true,
        logo: true,
        coverImage: true,
        shortDesc: true,
        city: true,
        isVerified: true,
        isFeatured: true,
        avgRating: true,
        totalReviews: true,
        totalProducts: true,
        pickupEnabled: true,
        subscription: { select: { plan: true, bankTransferEnabled: true } },
      },
      orderBy: [{ isFeatured: "desc" }, { totalOrders: "desc" }],
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.store.count({ where }),
  ]);
  return { stores, total };
}
export const readStoreFirstPage = unstable_cache(listPublicStores, ["public-stores-first-page-v1"], { revalidate: 15 });

export async function withEnglishBios<T extends { slug: string; shortDesc: string | null }>(stores: T[]) {
  // Both callers pass only visible, already-paginated public stores.
  const localized = await translatePublicCatalogFields("stall", stores.map(store => ({
    bio: {
      ar: store.shortDesc,
      en: englishStallDescription(store.shortDesc) ?? reviewedEnglishStallBio(store),
    },
  })));
  return stores.map((store, index) => ({
    ...store, shortDescEn: englishStallDescription(localized[index]?.bio, store.shortDesc),
  }));
}

