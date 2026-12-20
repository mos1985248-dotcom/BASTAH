"use client";

import { Check, Globe2 } from "lucide-react";
import { usePathname } from "next/navigation";
import drawer from "@/components/layout/mobile-drawer.module.css";
import { arabicHref, englishHref } from "@/lib/i18n/public-routes";

export default function LanguageSwitch({
  english = false, className, showIcon = false, split = false, preserveLocation = true, onNavigate,
}: { english?: boolean; className?: string; showIcon?: boolean; split?: boolean; preserveLocation?: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  const target = english ? arabicHref(pathname) : englishHref(pathname);
  const switchLanguage = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    onNavigate?.();
    if (!preserveLocation) return;
    event.preventDefault();
    const paired = target === (english ? pathname.slice(3) || "/" : "/en" + (pathname === "/" ? "" : pathname));
    window.location.assign(target + (paired ? window.location.search + window.location.hash : ""));
  };

  if (split) {
    return (
      <div className={drawer.choices} role="group" aria-label={english ? "Language" : "اللغة"}>
        {[english, !english].map(isEnglish => {
          const active = isEnglish === english;
          const label = isEnglish ? "English" : "عربي";
          const language = isEnglish ? "en" : "ar";
          const direction = isEnglish ? "ltr" : "rtl";
          return active ? (
            <span key={language} className={drawer.choice} aria-current="true" lang={language} dir={direction}>
              <Check size={15} aria-hidden="true" />{label}
            </span>
          ) : (
            <a key={language} className={drawer.choice} href={target} onClick={switchLanguage} lang={language} dir={direction}>{label}</a>
          );
        })}
      </div>
    );
  }

  return (
    <a href={target} className={className}
      onClick={switchLanguage}
      lang={english ? "ar" : "en"} dir={english ? "rtl" : "ltr"}
      aria-label={english ? "العربية" : "English"}
      style={className ? undefined : {
        display:"inline-flex", alignItems:"center", justifyContent:"center", minHeight:32, paddingInline:9,
        border:"1px solid currentColor", borderRadius:8, color:"inherit", fontSize:13, fontWeight:600,
        textDecoration:"none", whiteSpace:"nowrap",
      }}>
      {showIcon && <Globe2 size={17} aria-hidden="true" />}
      {english ? "العربية" : "EN"}
    </a>
  );
}
