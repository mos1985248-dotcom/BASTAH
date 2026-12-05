import type { Metadata } from "next";
import { sellerPlan } from "@/lib/i18n/english-seller-start";
import EnglishCreateStall from "@/components/i18n/EnglishCreateStall";
export const metadata: Metadata = { title:"Open your stall" };
export default async function Page({ searchParams }: { searchParams: Promise<{ plan?: string | string[] }> }) {
  return <EnglishCreateStall selectedPlan={sellerPlan((await searchParams).plan)} />;
}
