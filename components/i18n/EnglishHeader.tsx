"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { BookOpen, ChevronLeft, CircleHelp, Grid2X2, Heart, Home, Menu, Newspaper, Package, Search, ShoppingBag, Store, Tags, Truck, UserRound, X } from "lucide-react";
import { useCurrentUser } from "@/app/providers";
import { englishAccountHref } from "@/lib/i18n/english-account";
import LanguageSwitch from "./LanguageSwitch";
import s from "./english-header.module.css";
import MobileDrawer from "@/components/layout/MobileDrawer";
import drawer from "@/components/layout/mobile-drawer.module.css";

const links = [
  { href:"/en", label:"Home", key:"home" },
  { href:"/en/marketplace?view=stores#stores", label:"The Souk", key:"souk" },
  { href:"/en#categories", label:"Categories", key:"categories" },
  { href:"/en/marketplace", label:"Products", key:"products" },
  { href:"/en/offers", label:"Offers", key:"offers" },
  { href:"/en/blog", label:"Journal", key:"blog" },
  { href:"/en/story", label:"Our Story", key:"story" },
  { href:"/en/faq", label:"Help", key:"faq" },
] as const;
const icons = { home: Home, souk: Store, categories: Grid2X2, products: Package, offers: Tags, blog: Newspaper, story: BookOpen, faq: CircleHelp };
const actions = [
  { href:"/en/cart", label:"Cart", Icon:ShoppingBag },
  { href:"/en/favorites", label:"Favourites", Icon:Heart },
];

export default function EnglishHeader() {
  const pathname = usePathname();
  const accountHref = englishAccountHref(useCurrentUser());
  const [panel, setPanel] = useState<"search" | "menu" | null>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const searchToggle = useRef<HTMLButtonElement>(null);
  const menuToggle = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!panel) return;
    if (panel === "search") searchInput.current?.focus();
    const close = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setPanel(null);
      (panel === "search" ? searchToggle : menuToggle).current?.focus();
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [panel]);
  const [location, setLocation] = useState({ hash:"", stores:false, search:"" });
  useEffect(() => {
    const update = () => {
      const query = new URLSearchParams(window.location.search);
      setLocation({
        hash:window.location.hash, stores:query.get("view") === "stores",
        search:pathname === "/en/marketplace" ? (query.get("search") ?? "").slice(0,100) : "",
      });
    };
    update();
    window.addEventListener("hashchange", update);
    window.addEventListener("popstate", update);
    return () => { window.removeEventListener("hashchange", update); window.removeEventListener("popstate", update); };
  }, [pathname]);

  const isActive = (key: typeof links[number]["key"]) => {
    switch (key) {
      case "home": return pathname === "/en" && !location.hash;
      case "souk": return pathname === "/en/marketplace" && location.stores || pathname.startsWith("/en/store/") ||
        pathname === "/en" && location.hash === "#souk";
      case "products": return pathname === "/en/marketplace" && !location.stores && location.hash !== "#categories" || pathname.startsWith("/en/products/");
      case "categories": return (pathname === "/en" || pathname === "/en/marketplace") && location.hash === "#categories";
      default: return pathname === "/en/" + key || pathname.startsWith("/en/" + key + "/");
    }
  };

  return (
    <header className={s.header} data-english-header>
      <div className={s.announcement}>
        <span><Truck size={16} aria-hidden="true" /> Delivery to eligible areas in Saudi Arabia</span>
        <span className={s.family}><Heart size={15} aria-hidden="true" /> Support Saudi family businesses</span>
      </div>
      <div className={s.main}>
        <button type="button" ref={searchToggle} className={s.mobileSearchToggle} aria-label={panel==="search"?"Close search":"Open search"} aria-expanded={panel==="search"} aria-controls="english-mobile-search" onClick={()=>setPanel(panel==="search"?null:"search")}>
          {panel==="search"?<X size={20} aria-hidden="true"/>:<Search size={20} aria-hidden="true"/>}
        </button>
        <a href="/en" className={s.brand} aria-label="Bastah Mart home">
          <span className={s.mark}><Image src="/images/logo-icon.png" alt="" width={34} height={34} /></span>
          <span><strong>Bastah Mart</strong><small>The Saudi Souk, online</small></span>
        </a>
        <button type="button" ref={menuToggle} className={s.mobileMenuToggle} aria-label={panel==="menu"?"Close menu":"Open menu"} aria-expanded={panel==="menu"} aria-controls="english-site-menu" onClick={()=>setPanel(panel==="menu"?null:"menu")}>
          {panel==="menu"?<X size={20} aria-hidden="true"/>:<Menu size={20} aria-hidden="true"/>}
        </button>
        <form id="english-mobile-search" action="/en/marketplace" method="get" role="search" aria-label="Site search" className={s.search} data-open={panel==="search" || undefined}>
          <label htmlFor="english-site-search" className={s.srOnly}>Search products and stalls</label>
          <input ref={searchInput} key={pathname + ":" + location.search} id="english-site-search" name="search" type="search" maxLength={100} defaultValue={location.search} placeholder="Search products and stalls…" />
          <button type="submit" aria-label="Search"><Search size={19} strokeWidth={2} aria-hidden="true" /></button>
        </form>
        <div className={s.tools}>
          <div className={s.shortcuts}>
            {actions.map(({href,label,Icon}) => <a href={href} key={href} title={label} aria-label={label}><Icon size={19} strokeWidth={1.8} aria-hidden="true" /><span>{label}</span></a>)}
            <a href={accountHref} title="My Account" aria-label="My Account"><UserRound size={19} strokeWidth={1.8} aria-hidden="true" /><span>My Account</span></a>
          </div>
          <LanguageSwitch english className={s.language} showIcon />
        </div>
      </div>
      <div className={s.menu}>
        <nav className={s.menuInner} aria-label="Main navigation">
          {links.map(({href,label,key}) => <a key={key} href={href} onClick={()=>setPanel(null)} aria-current={isActive(key) ? key==="categories" ? "location" : "page" : undefined}>{label}</a>)}
        </nav>
      </div>
      {panel === "menu" && (
        <MobileDrawer id="english-site-menu" english onSearch={() => setPanel("search")}
          onClose={() => { setPanel(null); menuToggle.current?.focus(); }}>
          <nav className={drawer.links} aria-label="Main navigation">
            {links.map(({ href, label, key }) => {
              const Icon = icons[key];
              return (
                <a key={key} href={href} className={drawer.link} onClick={() => setPanel(null)}
                  aria-current={isActive(key) ? key === "categories" ? "location" : "page" : undefined}>
                  <Icon size={18} aria-hidden="true" />
                  <span className={drawer.label}>{label}</span>
                  <ChevronLeft size={16} className={drawer.arrow} aria-hidden="true" />
                </a>
              );
            })}
          </nav>
          <LanguageSwitch english split />
          <div className={drawer.choices}>
            {actions.map(({ href, label, Icon }) => (
              <a key={href} href={href} className={drawer.choice} onClick={() => setPanel(null)}
                aria-current={pathname === href ? "page" : undefined}>
                <Icon size={18} aria-hidden="true" />{label}
              </a>
            ))}
          </div>
        </MobileDrawer>
      )}
    </header>
  );
}
