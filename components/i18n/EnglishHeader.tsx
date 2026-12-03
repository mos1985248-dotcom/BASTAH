"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Heart, Search, ShoppingBag, Truck, UserRound } from "lucide-react";
import { useCurrentUser } from "@/app/providers";
import { englishAccountHref } from "@/lib/i18n/english-account";
import LanguageSwitch from "./LanguageSwitch";
import s from "./english-header.module.css";

const links = [
  { href:"/en", label:"Home", key:"home" },
  { href:"/en/marketplace?view=stores#stores", label:"Stall Walkway", key:"souk" },
  { href:"/en#categories", label:"Categories", key:"categories" },
  { href:"/en/marketplace", label:"Products", key:"products" },
  { href:"/en/offers", label:"Offers", key:"offers" },
  { href:"/en/blog", label:"Journal", key:"blog" },
  { href:"/en/story", label:"Our Story", key:"story" },
  { href:"/en/faq", label:"Help", key:"faq" },
] as const;
const actions = [
  { href:"/en/cart", label:"Cart", Icon:ShoppingBag },
  { href:"/en/favorites", label:"Favourites", Icon:Heart },
];

export default function EnglishHeader() {
  const pathname = usePathname();
  const accountHref = englishAccountHref(useCurrentUser());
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
        <a href="/en" className={s.brand} aria-label="Bastah Mart home">
          <span className={s.mark}><Image src="/images/logo-icon.png" alt="" width={34} height={34} /></span>
          <span><strong>Bastah Mart</strong><small>The Saudi Souk, online</small></span>
        </a>
        <form action="/en/marketplace" method="get" role="search" aria-label="Site search" className={s.search}>
          <label htmlFor="english-site-search" className={s.srOnly}>Search products and stalls</label>
          <input key={pathname + ":" + location.search} id="english-site-search" name="search" type="search" maxLength={100} defaultValue={location.search} placeholder="Search products and stalls…" />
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
          {links.map(({href,label,key}) => <a key={key} href={href} aria-current={isActive(key) ? key==="categories" ? "location" : "page" : undefined}>{label}</a>)}
        </nav>
      </div>
    </header>
  );
}
