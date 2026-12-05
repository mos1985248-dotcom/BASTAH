import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "تواصل معنا والدعم | بسطة مارت",
  description: "طلبات الدعم ومتابعة الردود من حسابك في بسطة مارت.",
};

export default function PageLayout({ children }: { children: React.ReactNode }) {
  return children;
}
