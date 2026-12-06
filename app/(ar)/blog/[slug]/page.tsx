import { bilingualMetadata, pageDescription, unpublishedMetadata } from "@/lib/share-metadata";
import { qualifiedShareImage } from "@/lib/share-image-source";
// app/blog/[slug]/page.tsx
// Server Component — مسؤول فقط عن generateMetadata (SEO/OpenGraph حقيقي لكل
// مقال) ثم يعرض BlogPostClient الذي يحمل نفس منطق الجلب والعرض السابق
// بدون أي تغيير. هذا النمط القياسي بـ Next.js App Router لدمج SEO ديناميكي
// مع صفحات تعتمد client-side fetching.

import type { Metadata } from "next";
import { formatPlatformCopy } from "@/lib/brand";
import { prisma } from "@/lib/prisma";
import { blogCoverImage } from "@/lib/blog-covers";
import BlogPostClient from "@/components/blog/BlogPostClient";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await prisma.blogPost.findFirst({
    where: { slug, isPublished: true },
    select: { titleAr: true, excerptAr: true, coverImage: true },
  });
  if (!post) return unpublishedMetadata("ar");
  return bilingualMetadata("ar", "/blog/" + encodeURIComponent(slug), {
    title: formatPlatformCopy(post.titleAr),
    description: pageDescription(post.excerptAr && formatPlatformCopy(post.excerptAr), "مقال من مدونة بسطة مارت عن السوق السعودي والأسر المنتجة."),
    type: "article",
    image: qualifiedShareImage("article", slug, [blogCoverImage(slug, post.coverImage)]),
  });
}

export default async function BlogPostPage({ params: routeParams }: Props) {
  const params = await routeParams;
  return <BlogPostClient slug={params.slug} />;
}
