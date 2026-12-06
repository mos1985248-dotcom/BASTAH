import { bilingualMetadata } from "@/lib/share-metadata";
import type { Metadata } from "next";

export const metadata: Metadata = bilingualMetadata("ar", "/reset-password", {
  title: "استعادة كلمة المرور | بسطة مارت",
  description: "استعد الوصول إلى حسابك في بسطة مارت بأمان.",
  noindex: true,
});

export default function PageLayout({ children }: { children: React.ReactNode }) {
  return children;
}
