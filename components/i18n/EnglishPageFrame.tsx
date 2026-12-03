"use client";

import { usePathname } from "next/navigation";
import EnglishHeader from "./EnglishHeader";
import EnglishFooter from "./EnglishFooter";
import EnglishBottomNav from "./EnglishBottomNav";
import PublicMunira from "@/components/munira/PublicMunira";
import s from "@/app/en/english.module.css";

export default function EnglishPageFrame({children}:{children:React.ReactNode}) {
  const pathname = usePathname();
  const seller = pathname === "/en/seller" || pathname.startsWith("/en/seller/");
  return <>
    {!seller && <EnglishHeader />}
    <main className={s.main} id="english-main" data-seller-workspace={seller || undefined}>{children}</main>
    {!seller && <><EnglishFooter /><EnglishBottomNav/><PublicMunira locale="en"/></>}
  </>;
}
