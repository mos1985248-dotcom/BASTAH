// components/marketplace/MarketplaceHero.tsx
import { t } from "@/theme";
import { uiVars } from "@/components/ui/vars";
import SearchBar from "@/components/layout/SearchBar";
import s from "./market.module.css";

export default function MarketplaceHero({
  search,
  onSearchChange,
  onSubmit,
  english = false,
}: {
  search: string;
  english?: boolean;
  onSearchChange: (v: string) => void;
  onSubmit: () => void;
}) {
  return (
    <section data-munira-clear="" className={s.heroWrap} style={{ ...uiVars, maxWidth: t.layout.containerMaxWidth }}>
      <div className={s.hero}>
        <svg className={s.heroHeritage} viewBox="0 0 320 24" fill="none" aria-hidden="true" focusable="false">
          <path d="M2 23V8L12 2L22 8V14H48L54 8L60 14H88 M318 23V8L308 2L298 8V14H272L266 8L260 14H232" />
          <path d="M30 10L34 14L30 18L26 14Z M290 10L294 14L290 18L286 14Z" className={s.heroHeritageDiamond}/>
        </svg>
        <p className={s.heroKicker}>
          <span className={s.marketKickerDesktop}>{english ? "Bastah Mart Souk" : "سوق بسطة مارت"}</span>
          <span className={s.marketHeritageSign}>
            <svg viewBox="0 0 32 18" aria-hidden="true" focusable="false">
              <path d="M1 9L5 5L9 9L5 13Z M11 15L18 3L25 15Z M26 9L29 6L32 9L29 12Z"/>
              <path d="M14 15L18 8L22 15Z" className={s.marketSignInset}/>
            </svg>
            <span>{english ? "The Souk" : "السوق"}</span>
            <svg viewBox="0 0 32 18" aria-hidden="true" focusable="false">
              <path d="M1 9L5 5L9 9L5 13Z M11 15L18 3L25 15Z M26 9L29 6L32 9L29 12Z"/>
              <path d="M14 15L18 8L22 15Z" className={s.marketSignInset}/>
            </svg>
          </span>
        </p>
        <h1 className={s.heroTitle} style={english ? undefined : { fontFamily: t.typography.fontFamily.display }}>
          {english ? "Shop from Saudi homes" : "تسوّق من بيوت سعودية"}
        </h1>
        <p className={s.heroSub}>{english ? "Goods and crafts made by Saudi families" : "منتجات وحرف يدوية من الأسر السعودية المنتجة"}</p>
        <div className={s.heroSearch}>
          <SearchBar
            value={search}
            onChange={onSearchChange}
            onSubmit={onSubmit}
            placeholder={english ? "Search for a product or stall…" : "ابحث عن منتج أو بسطة..."}
            english={english}
            variant="onDark"
            showLeadingIcon={false}
          />
        </div>
      </div>
    </section>
  );
}
