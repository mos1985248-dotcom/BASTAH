import { bilingualMetadata } from "@/lib/share-metadata";
import type { Metadata } from "next";

export const metadata: Metadata = bilingualMetadata("ar", "/login", {
  title: "تسجيل الدخول | بسطة مارت",
  description: "سجّل دخولك إلى بسطة مارت للوصول إلى حسابك والتسوّق وإدارة متجرك.",
  noindex: true,
});

export default function PageLayout({ children }: { children: React.ReactNode }) {
  return children;
}
