// components/layout/Navbar.tsx
"use client";
import { useEffect, useState, type CSSProperties } from "react";
import Image from "next/image";
import { Menu, Search, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { t } from "@/theme";
import { uiVars } from "@/components/ui/vars";
import { useCurrentUser } from "@/app/providers";
import NavTopBar from "./NavTopBar";
import LanguageSwitch from "@/components/i18n/LanguageSwitch";
import NavLinks from "./NavLinks";
import MobileNav from "./MobileNav";
import NavAuthArea from "./NavAuthArea";
import NavIconLinks, { useNavCounts } from "./NavIconLinks";
import SearchBar from "./SearchBar";
import { NotificationBell } from "@/components/NotificationBell";
import s from "./nav.module.css";

// الترويسة أعرض قليلاً من محتوى الصفحات لتتسع للروابط والبحث والأيقونات
const headerVars = { ...uiVars, "--nav-max": "1440px" } as CSSProperties;

export default function Navbar({ homeMobileNav = false, marketplaceHeader = false }: {
  homeMobileNav?: boolean;
  marketplaceHeader?: boolean;
}) {
  const { user, loading } = useCurrentUser();
  const counts = useNavCounts(user?.id);
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const submitSearch = () => {
    router.push(
      search.trim()
        ? `/marketplace?search=${encodeURIComponent(search.trim())}`
        : "/marketplace",
    );
    setSearchOpen(false);
  };

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  return (
    <header className={`${s.header}${homeMobileNav ? ` ${s.homeHeader}` : ""}${marketplaceHeader ? ` ${s.marketplaceHeader}` : ""}`} style={headerVars}>
      <NavTopBar />

      <div className={`${s.main}${menuOpen ? ` ${s.menuOpen}` : ""}`}>
        <button
          type="button"
          className={s.menuBtn}
          onClick={() => setMenuOpen((v) => !v)}
          aria-expanded={menuOpen}
          aria-controls="mobile-nav"
          aria-label={menuOpen ? "إغلاق القائمة" : "فتح القائمة"}
        >
          {menuOpen ? <X size={20} strokeWidth={1.9} /> : <Menu size={20} strokeWidth={1.9} />}
        </button>

        <LanguageSwitch className={s.mobileLanguage} />

        {/* الشعار */}
        <a href="/" className={s.logo} aria-label="بسطة مارت — الصفحة الرئيسية">
          <span className={s.logoMark}>
            <Image
              src="/images/logo-icon.png"
              alt=""
              width={36}
              height={36}
              priority
              className={s.logoImage}
            />
          </span>
          <span className={s.brand}>
            <span className={s.brandName}>بسطة مارت</span>
            <span className={s.tagline}>منصة الأسر المنتجة السعودية</span>
          </span>
        </a>

        {/* روابط التنقل (الشاشات الكبيرة) */}
        <div className={s.nav}>
          <NavLinks />
        </div>

        {/* البحث (التابلت والكمبيوتر) */}
        <div className={s.search}>
          <SearchBar value={search} onChange={setSearch} onSubmit={submitSearch} />
          <LanguageSwitch className={s.desktopLanguage} showIcon />
        </div>

        {/* زر البحث (الجوال) */}
        <button
          type="button"
          className={s.toggleBtn}
          onClick={() => setSearchOpen((v) => !v)}
          aria-expanded={searchOpen}
          aria-label="البحث"
        >
          {searchOpen ? <X size={19} strokeWidth={1.9} /> : <Search size={19} strokeWidth={1.9} />}
        </button>

        {/* السلة والمفضلة والإشعارات والحساب */}
        <div className={user ? s.actions : `${s.actions} ${s.guestActions}`}>
          <NavIconLinks {...counts} />
          {user && (
            <span className={s.bellWrap}>
              <NotificationBell key={user.id} userId={user.id} />
            </span>
          )}
          <NavAuthArea user={user} loading={loading} />
        </div>
      </div>

      {searchOpen && (
        <div className={s.mobileSearch}>
          <SearchBar value={search} onChange={setSearch} onSubmit={submitSearch} />
        </div>
      )}
      {menuOpen && <MobileNav onNavigate={() => setMenuOpen(false)} />}
    </header>
  );
}
