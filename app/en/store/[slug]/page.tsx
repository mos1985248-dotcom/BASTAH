import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import EnglishStoreProducts from "@/components/i18n/EnglishStoreProducts";
import { displayCity } from "@/lib/i18n/catalog-en";
import { displayStoreName, displayStoreNameLanguage } from "@/lib/i18n/store-name-en";
import { storeRouteSlug } from "@/lib/i18n/store-route-slug";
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
    },
  }),
);

async function storeForRoute(params: Props["params"]) {
  const slug = storeRouteSlug((await params).slug);
  return slug ? readPublicStore(slug) : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const store = await storeForRoute(params);
  if (!store) return { title: "Stall not found", robots: { index: false, follow: false } };

  const slug = encodeURIComponent(store.slug);
  const english = `/en/store/${slug}`;
  return {
    title: displayStoreName(store),
    alternates: { canonical: english, languages: { ar: `/store/${slug}`, en: english } },
  };
}

export default async function Page({ params }: Props) {
  const store = await storeForRoute(params);
  if (!store) notFound();

  const originalDescription = store.description ?? store.shortDesc;
  const whatsapp = store.whatsapp?.replace(/\D/g, "");
  const city = displayCity(store.city);

  return (
    <div className={s.wrap}>
      <section className={s.section} aria-labelledby="english-shop-name">
        <a href="/en/marketplace?view=stores">← Back to the Souk</a>
        <div className={s.storeHero}>
          {store.coverImage && <img src={store.coverImage} alt="" decoding="async" />}
          <div>
            <h1 id="english-shop-name">
              <bdi lang={displayStoreNameLanguage(store)}>{displayStoreName(store)}</bdi>
            </h1>
            {(city || store.isVerified) && (
              <p>
                {city && <bdi>{city}</bdi>}
                {city && store.isVerified && " · "}
                {store.isVerified && "Verified stall"}
              </p>
            )}
            {store.totalReviews > 0 && <p>Rating: {store.avgRating.toFixed(1)} / 5 ({store.totalReviews})</p>}
            {store.pickupEnabled && <p>Pickup may be available. Confirm during checkout.</p>}
            {whatsapp && (
              <a className={s.cta} href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer">
                Contact stall on WhatsApp
              </a>
            )}
          </div>
        </div>
        <EnglishStoreProducts storeId={store.id} />
        {originalDescription && (
          <details className={s.card}>
            <summary>Read the seller’s original description in Arabic</summary>
            <p dir="auto" lang="ar">{originalDescription}</p>
          </details>
        )}
      </section>
    </div>
  );
}
