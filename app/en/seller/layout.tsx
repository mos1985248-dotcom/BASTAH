import type { Metadata } from "next";
import EnglishSellerWorkspace from "@/components/i18n/EnglishSellerWorkspace";

export const metadata: Metadata = {
  title: { default: "Seller dashboard", template: "%s | Bastah Mart Seller" },
  robots: { index: false, follow: false },
};

export default function SellerLayout({children}:{children:React.ReactNode}) {
  return <EnglishSellerWorkspace>{children}</EnglishSellerWorkspace>;
}
