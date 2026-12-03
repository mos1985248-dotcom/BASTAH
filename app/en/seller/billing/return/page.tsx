import type { Metadata } from "next";
import PaymentStatus from "@/components/i18n/seller-billing/PaymentStatus";

export const metadata: Metadata = { title: "Subscription payment status" };

export default async function Page({
  searchParams,
}: { searchParams: Promise<{ invoiceId?: string | string[] }> }) {
  const { invoiceId } = await searchParams;
  return <PaymentStatus invoiceId={typeof invoiceId === "string" ? invoiceId : null} />;
}
