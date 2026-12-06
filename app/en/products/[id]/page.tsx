import { displayStoreName } from "@/lib/i18n/store-name-en";
import { bilingualMetadata, pageDescription, unpublishedMetadata } from "@/lib/share-metadata";
import { qualifiedShareImage } from "@/lib/share-image-source";
import type { Metadata } from "next";
import { cache } from "react";
import { notFound } from "next/navigation";
import { getProductDetail } from "@/lib/product-detail-read";
import { displayName, displayCategory } from "@/lib/i18n/catalog-en";
import ProductGallery from "@/components/product/ProductGallery";
import EnglishPurchase from "@/components/i18n/EnglishPurchase";
import EnglishProductExtras from "@/components/i18n/EnglishProductExtras";
import s from "../../english.module.css";

export const dynamic = "force-dynamic";
const read = cache((id: string) => getProductDetail(id, true));
type Props = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const product = await read(id);
  if (!product) return unpublishedMetadata("en");
  const name = displayName(product);
  const stall = displayStoreName(product.store);
  return bilingualMetadata("en", "/products/" + encodeURIComponent(id), {
    title: `${name} | ${stall}`,
    description: pageDescription(product.shortDescEn, `Discover ${name} from ${stall} on Bastah Mart.`),
    image: qualifiedShareImage("product", id, [product.mainImage, product.productImages[0]?.url, product.images[0], product.store.coverImage]),
  });
}

export default async function Page({ params }: Props) {
  const { id } = await params;
  const product = await read(id);
  if (!product) notFound();
  const images = [...new Set([product.mainImage, ...product.productImages.map(i => i.url), ...(product.images ?? [])]
    .filter((value): value is string => Boolean(value)))].map((url, position) => (
    product.productImages.find(i => i.url === url) ?? { id: url, url, thumbnailUrl: url, isCover: position === 0, position }
  ));
  const name = displayName(product);
  const description = product.descEn?.trim() || product.shortDescEn?.trim();
  const original = product.descAr?.trim() || product.shortDescAr?.trim();
  return (
    <div className={`${s.wrap} ${s.productDetail}`} data-product-detail>
      <section className={s.section}>
        <nav className={s.productCrumbs} aria-label="Breadcrumb">
          <a href="/en">Home</a><span aria-hidden="true">›</span><a href="/en/marketplace">The souk</a>
          {product.category && <>
            <span aria-hidden="true">›</span>
            <a href={"/en/marketplace?category=" + encodeURIComponent(product.category.slug)}><bdi>{displayCategory(product.category)}</bdi></a>
          </>}
        </nav>
        <div className={s.detailGrid}>
          <ProductGallery images={images} mainImage={product.mainImage} videoUrl={product.videoUrl} nameAr={name} isFeatured={product.isFeatured} english />
          <EnglishPurchase id={id} snapshot={{
            nameAr: product.nameAr, nameEn: product.nameEn, descAr: product.descAr,
            descEn: product.descEn, isHandmade: product.isHandmade,
            totalSold: product.totalSold, totalReviews: product.totalReviews, avgRating: product.avgRating,
            store: { slug: product.store.slug, isDemo: product.store.isDemo, nameAr: product.store.nameAr, nameEn: product.store.nameEn, isVerified: product.store.isVerified },
          }} />
        </div>
        <div className={s.productLower}>
          <article className={s.card}>
            <h2>About this product</h2>
            {description ? <p className={s.productDescription}>{description}</p> : original ? <>
              <p className={s.note}>The maker’s original Arabic description is shown below.</p>
              <p className={s.productDescription} dir="auto" lang="ar">{original}</p>
            </> : <p>The maker has not added a description yet.</p>}
          </article>
          <EnglishProductExtras productId={id} storeId={product.store.id} category={product.category?.slug} />
        </div>
      </section>
    </div>
  );
}
