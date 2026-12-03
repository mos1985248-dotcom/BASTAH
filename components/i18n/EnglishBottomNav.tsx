"use client";

import { usePathname } from "next/navigation";
import { Home, Store, ShoppingBag, Heart, UserRound } from "lucide-react";
import { useCurrentUser } from "@/app/providers";
import { englishAccountHref, englishAccountPath } from "@/lib/i18n/english-account";
import s from "@/app/en/english.module.css";

const links = [
  { href:"/en", label:"Home", Icon:Home },
  { href:"/en/marketplace?view=stores", label:"Souk", Icon:Store },
  { href:"/en/cart", label:"Cart", Icon:ShoppingBag },
  { href:"/en/favorites", label:"Favourites", Icon:Heart },
  { href:englishAccountPath, label:"Account", Icon:UserRound },
];

export default function EnglishBottomNav() {
  const path = usePathname();
  const accountHref = englishAccountHref(useCurrentUser());
  return <nav className={s.englishBottomNav} aria-label="Mobile navigation">
    {links.map(({ href, label, Icon }) => {
      const root = href.split("?")[0];
      const active = path === root || (root !== "/en" && path.startsWith(root + "/"));
      return <a key={href} href={href === englishAccountPath ? accountHref : href} aria-current={active ? "page" : undefined}><Icon aria-hidden="true" />{label}</a>;
    })}
  </nav>;
}
