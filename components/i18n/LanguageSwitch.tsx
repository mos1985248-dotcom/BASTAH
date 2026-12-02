"use client";
import { usePathname } from "next/navigation";
import { arabicHref, englishHref } from "@/lib/i18n/public-routes";
export default function LanguageSwitch({ english = false }: { english?: boolean }) {
  const pathname = usePathname();
  return <a href={english ? arabicHref(pathname) : englishHref(pathname)} lang={english ? "ar" : "en"} dir={english ? "rtl" : "ltr"} aria-label={english ? "العربية" : "English"} style={{ display:"inline-flex", alignItems:"center", justifyContent:"center", minHeight:32, paddingInline:9, border:"1px solid currentColor", borderRadius:8, color:"inherit", fontSize:13, fontWeight:600, textDecoration:"none", whiteSpace:"nowrap" }}>{english ? "العربية" : "EN"}</a>;
}
