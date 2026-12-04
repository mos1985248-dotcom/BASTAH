import type { Metadata } from "next";
import EnglishSellerSettings from "@/components/i18n/seller-settings/EnglishSellerSettings";

export const metadata: Metadata = { title: "Stall settings" };

export default function Page() {
  return <EnglishSellerSettings />;
}
