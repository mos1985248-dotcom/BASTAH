// app/page.tsx
import type { Metadata } from "next";
import HomeClient from "@/components/home/HomeClient";
import CategoryNav from "@/components/home/CategoryNav";
import FeaturedStores from "@/components/home/FeaturedStores";
import PlansSection from "@/components/home/PlansSection";
import { getPageCategories, getPagePlans, getPageStalls } from "@/lib/public-page-data";
import { bilingualMetadata } from "@/lib/share-metadata";

export const metadata: Metadata = bilingualMetadata("ar", "/", {
  title: "بسطة مارت | سوق الأسر المنتجة السعودية",
  description: "اكتشف منتجات الأسر المنتجة والحرفيين السعوديين، من التمور والقهوة إلى القطع اليدوية، في سوق مستوحى من البسطات الشعبية.",
});

export default async function HomePage() {
  const [categories, stalls, plans] = await Promise.all([getPageCategories(), getPageStalls("ar"), getPagePlans()]);
  return <HomeClient categories={<CategoryNav categories={categories} />} stalls={<FeaturedStores stores={stalls} />} plans={<PlansSection plans={plans} />} />;
}
