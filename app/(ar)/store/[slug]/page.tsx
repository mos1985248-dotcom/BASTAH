import { shareMetadata, pageDescription, unpublishedMetadata } from "@/lib/share-metadata";
import { qualifiedShareImage } from "@/lib/share-image-source";
// app/store/[slug]/page.tsx
import type { Metadata } from "next";
import { storeRouteSlug } from "@/lib/i18n/store-route-slug";
import { prisma } from "@/lib/prisma";
import { isSubscriptionInGoodStanding } from "@/lib/subscription-limits";
import StoreDetailClient from "@/components/store/StoreDetailClient";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const slug = storeRouteSlug((await params).slug);
  const store = slug ? await prisma.store.findFirst({
    // Keep the same public storefront visibility as the Arabic route.
    where: { slug, status: "ACTIVE" },
    select: { nameAr: true, shortDesc: true, city: true, coverImage: true, logo: true, subscription: { select: { status: true } } },
  }) : null;
  if (!store || !slug) return unpublishedMetadata("ar");
  const goodStanding = Boolean(store.subscription && isSubscriptionInGoodStanding(store.subscription.status));
  const path = "/store/" + encodeURIComponent(slug);
  return shareMetadata({
    locale: "ar", path,
    ...(goodStanding ? { paths: { ar: path, en: "/en" + path } } : { noindex: true }),
    title: store.nameAr,
    description: pageDescription(store.shortDesc, `تعرّف على بسطة ${store.nameAr}${store.city ? ` من ${store.city}` : ""} ومنتجاتها على بسطة مارت.`),
    image: qualifiedShareImage("stall", slug, [store.coverImage, store.logo]),
  });
}

export default function StorePage() {
  return <StoreDetailClient />;
}
