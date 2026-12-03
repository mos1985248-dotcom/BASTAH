import type { Metadata } from "next";
import Receipt from "@/components/i18n/seller-billing/Receipt";

export const metadata: Metadata = { title: "Subscription payment receipt" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <Receipt invoiceId={id} />;
}
