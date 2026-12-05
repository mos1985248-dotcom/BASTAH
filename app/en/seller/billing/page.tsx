import type { Metadata } from "next";
import { sellerPlan } from "@/lib/i18n/english-seller-start";
import BillingWorkspace from "@/components/i18n/seller-billing/BillingWorkspace";

export const metadata: Metadata = { title: "Subscription and billing" };

export default async function Page({ searchParams }: { searchParams: Promise<{ plan?: string | string[] }> }) {
  return <BillingWorkspace requestedPlan={sellerPlan((await searchParams).plan)} />;
}
