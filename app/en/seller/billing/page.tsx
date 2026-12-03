import type { Metadata } from "next";
import BillingWorkspace from "@/components/i18n/seller-billing/BillingWorkspace";

export const metadata: Metadata = { title: "Subscription and billing" };

export default function Page() {
  return <BillingWorkspace />;
}
