import { getPagePlans } from "@/lib/public-page-data";
import { bilingualMetadata } from "@/lib/share-metadata";
// app/pricing/page.tsx
import type { Metadata } from "next";
import PricingClient from "@/components/pricing/PricingClient";
import { SHIPPING_FEE_COPY } from "@/src/config/site";

export const metadata: Metadata = bilingualMetadata("ar", "/pricing", {
  title: "الأسعار والباقات | بسطة مارت",
  description: `باقات اشتراك بسطة مارت — بدون عمولة على مبيعاتك. ${SHIPPING_FEE_COPY}`,
});

export default async function PricingPage() {
  return <PricingClient plans={await getPagePlans()} />;
}
