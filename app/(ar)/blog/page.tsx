import { bilingualMetadata } from "@/lib/share-metadata";
// app/blog/page.tsx
import type { Metadata } from "next";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import BlogListClient from "@/components/blog/BlogListClient";

export const metadata: Metadata = bilingualMetadata("ar", "/blog", {
  title: "المدونة | بسطة مارت",
  description: "نصائح لأصحاب البسطات وأخبار المنصة من مدونة بسطة مارت",
});

export default async function BlogPage() {
  await connection();
  let categories: string[] = [];
  try {
    const published = await prisma.blogPost.groupBy({
      by: ["category"],
      where: { isPublished: true },
    });
    categories = published.map(({ category }) => category);
  } catch (error) {
    console.error("[Blog categories]", error);
  }
  return <BlogListClient categories={categories} />;
}
