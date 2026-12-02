"use client";
import { usePathname } from "next/navigation";
import { arabicHref, englishHref } from "@/lib/i18n/public-routes";
export default function LanguageSwitch({ english = false }: { english?: boolean }) {
  const pathname = usePathname();
  const target=english ? arabicHref(pathname) : englishHref(pathname);
  return <a href={target} onClick={event=>{if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||event.button!==0)return;event.preventDefault();const paired=target===(english?pathname.slice(3)||"/":"/en"+(pathname==="/"?"":pathname));window.location.assign(target+(paired?window.location.search+window.location.hash:""));}} lang={english ? "ar" : "en"} dir={english ? "rtl" : "ltr"} aria-label={english ? "العربية" : "English"} style={{ display:"inline-flex", alignItems:"center", justifyContent:"center", minHeight:32, paddingInline:9, border:"1px solid currentColor", borderRadius:8, color:"inherit", fontSize:13, fontWeight:600, textDecoration:"none", whiteSpace:"nowrap" }}>{english ? "العربية" : "EN"}</a>;
}
