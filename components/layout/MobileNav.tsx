// قائمة الجوال والتابلت: الروابط الحالية مع تمييز قسم السوق النشط.
"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, ChevronLeft, Grid2X2, Heart, Home, Newspaper, ShoppingCart, Store, Tags } from "lucide-react";
import { NAV_LINKS, isNavActive, useNavHash } from "./NavLinks";
import s from "./mobile-drawer.module.css";
import MobileDrawer from "./MobileDrawer";
import LanguageSwitch from "@/components/i18n/LanguageSwitch";

const ICONS = {
  "/": Home,
  "/marketplace?view=stores#stores": Store,
  "/marketplace#categories": Grid2X2,
  "/offers": Tags,
  "/blog": Newspaper,
  "/story": BookOpen,
};

export function isMobileNavActive(pathname: string, href: string, hash: string) {
  return isNavActive(pathname, href, hash);
}

export default function MobileNav({ onNavigate, onSearch, account }: { onNavigate: () => void; onSearch: () => void; account?: React.ReactNode }) {
  const pathname = usePathname();
  const hash = useNavHash();
  return (
    <MobileDrawer id="mobile-nav" onClose={onNavigate} onSearch={onSearch}>
      <nav className={s.links} aria-label="قائمة التنقل">
        {NAV_LINKS.map((l) => {
          const active = isMobileNavActive(pathname, l.href, hash);
          const Icon = ICONS[l.href as keyof typeof ICONS] ?? Store;
          return (
            <a
              key={l.label}
              href={l.href}
              onClick={onNavigate}
              className={s.link}
              aria-current={active ? "page" : undefined}
            >
              <Icon size={18} strokeWidth={1.7} aria-hidden="true" />
              <span className={s.label}>{l.label}</span>
              <ChevronLeft size={16} strokeWidth={1.7} className={s.arrow} aria-hidden="true" />
            </a>
          );
        })}
      </nav>
      <LanguageSwitch split preserveLocation={false} onNavigate={onNavigate} />
      <div className={s.choices}>
        <a href="/favorites" onClick={onNavigate} className={s.choice} aria-current={isNavActive(pathname, "/favorites") ? "page" : undefined}>
          <Heart size={18} strokeWidth={1.7} aria-hidden="true" />المفضلة
        </a>
        <Link prefetch={false} href="/cart" onClick={onNavigate} className={s.choice} aria-current={isNavActive(pathname, "/cart") ? "page" : undefined}>
          <ShoppingCart size={18} strokeWidth={1.7} aria-hidden="true" />السلة
        </Link>
      </div>
      {account && <div className={s.mobileAccount}>{account}</div>}
    </MobileDrawer>
  );
}
