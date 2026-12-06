import { bilingualMetadata, pageDescription, unpublishedMetadata } from "@/lib/share-metadata";
import { qualifiedShareImage } from "@/lib/share-image-source";
// app/products/[id]/page.tsx
import type { Metadata } from "next";
import { cache } from "react";
import { getProductDetail } from "@/lib/product-detail-read";
import type { ProductDetail } from "@/components/product/types";

// Request-scoped memoization only: metadata and page reuse the same public read.
const readPublicProduct = cache((id: string) => getProductDetail(id, true));
import ProductDetailClient from "@/components/product/ProductDetailClient";

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const product = await readPublicProduct(id).catch(() => null);
  if (!product) return unpublishedMetadata("ar");
  return bilingualMetadata("ar", "/products/" + encodeURIComponent(id), {
    title: `${product.nameAr} | ${product.store.nameAr}`,
    description: pageDescription(product.shortDescAr, `اكتشف ${product.nameAr} من بسطة ${product.store.nameAr} على بسطة مارت.`),
    image: qualifiedShareImage("product", id, [product.mainImage, product.productImages[0]?.url, product.images[0], product.store.coverImage]),
  });
}

export default async function ProductDetailPage({ params }: Props) {
  const { id } = await params;
  const p = await readPublicProduct(id).catch(() => null);
  // Explicitly serialize only the fields required by the public UI. Never
  // expose owner ids, subscription info, cost, or private metadata in HTML.
  const initialProduct: ProductDetail | null = p ? {
    id:p.id,nameAr:p.nameAr,descAr:p.descAr,price:p.price,comparePrice:p.comparePrice,
    quantity:p.quantity,mainImage:p.mainImage,videoUrl:p.videoUrl,avgRating:p.avgRating,
    totalReviews:p.totalReviews,totalSold:p.totalSold,isHandmade:p.isHandmade,isFeatured:p.isFeatured,tags:p.tags,
    category:p.category,
    productImages:p.productImages.map(i=>({id:i.id,url:i.url,thumbnailUrl:i.thumbnailUrl,isCover:i.isCover,position:i.position})),
    variants:p.variants.map(v=>({id:v.id,nameAr:v.nameAr,options:Array.isArray(v.options)?v.options as unknown as ProductDetail["variants"][number]["options"]:[],price:v.price,quantity:v.quantity,sku:v.sku,image:v.image})),
    store:{id:p.store.id,nameAr:p.store.nameAr,slug:p.store.slug,isDemo:p.store.isDemo,city:p.store.city,whatsapp:p.store.whatsapp,
      isVerified:p.store.isVerified,logo:p.store.logo,avgRating:p.store.avgRating,totalReviews:p.store.totalReviews,totalFollowers:p.store.totalFollowers,
      publicInfo:p.store.publicInfo ? {workingHours:p.store.publicInfo.workingHours,returnPolicyDays:p.store.publicInfo.returnPolicyDays,
      shippingCoverage:p.store.publicInfo.shippingCoverage,deliveryPartner:p.store.publicInfo.deliveryPartner,
      paymentMethods:p.store.publicInfo.paymentMethods,prepTimeDays:p.store.publicInfo.prepTimeDays}:null}
  } : null;
  // Nonpublic products still go through the existing authenticated API after
  // hydration, allowing authorized owners/admins without exposing them in SSR.
  return <ProductDetailClient key={id} initialProduct={initialProduct} />;
}
