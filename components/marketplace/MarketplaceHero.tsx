// components/marketplace/MarketplaceHero.tsx
import { t } from "@/theme";
import { uiVars } from "@/components/ui/vars";
import SearchBar from "@/components/layout/SearchBar";
import s from "./market.module.css";

export default function MarketplaceHero({
  search,
  onSearchChange,
  onSubmit,
}: {
  search: string;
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
        <p className={s.heroKicker}>سوق بسطة مارت</p>
        <h1 className={s.heroTitle} style={{ fontFamily: t.typography.fontFamily.display }}>
          تسوّق من بيوت سعودية
        </h1>
        <p className={s.heroSub}>منتجات وحرف يدوية من الأسر السعودية المنتجة</p>
        <div className={s.heroSearch}>
          <SearchBar
            value={search}
            onChange={onSearchChange}
            onSubmit={onSubmit}
            placeholder="ابحث عن منتج أو بسطة..."
            variant="onDark"
            showLeadingIcon={false}
          />
        </div>
      </div>
    </section>
  );
}
