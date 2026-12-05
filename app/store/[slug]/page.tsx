// app/store/[slug]/page.tsx
import type { Metadata } from "next";
import { storeRouteSlug } from "@/lib/i18n/store-route-slug";
import { prisma } from "@/lib/prisma";
import { isSubscriptionInGoodStanding } from "@/lib/subscription-limits";
import { publicShareMetadata } from "@/lib/seo/public-share";
import StoreDetailClient from "@/components/store/StoreDetailClient";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params: routeParams }: Props): Promise<Metadata> {
  const params = await routeParams;
  const slug = storeRouteSlug(params.slug);
  const store = slug ? await prisma.store.findFirst({
    // Match the public store detail endpoint: an active storefront may remain visible
    // even when its subscription does not permit public product listings.
    where: { slug, status: "ACTIVE" },
    select: { nameAr: true, shortDesc: true, city: true, coverImage: true, logo: true, subscription: { select: { status: true } } },
  }) : null;

  if (!store || !slug) {
    return { title: "بسطة مارت | سوق الأسر المنتجة السعودية", robots: { index: false, follow: false }, openGraph: null, twitter: null };
  }

  const description = store.shortDesc?.trim() || `${store.nameAr} — بسطة سعودية${store.city ? ` من ${store.city}` : ""} على بسطة مارت`;
  return {
    ...publicShareMetadata({
      locale: "ar", path: "/store/" + encodeURIComponent(slug),
      title: `${store.nameAr} | بسطة مارت`, description,
      image: store.coverImage, fallbackImage: store.logo,
    }),
    // Preserve the existing indexing restriction for inactive subscriptions.
    ...(store.subscription && isSubscriptionInGoodStanding(store.subscription.status)
      ? {} : { robots: { index: false, follow: false } }),
  };
}

export default function StorePage() {
  return <StoreDetailClient />;
}
