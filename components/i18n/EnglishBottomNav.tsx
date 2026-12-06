"use client";

import { usePathname } from "next/navigation";
import { Home, Store, ShoppingBag, SquarePlus, UserRound } from "lucide-react";
import { useCurrentUser } from "@/app/providers";
import { englishAccountHref, englishAccountPath } from "@/lib/i18n/english-account";
import s from "@/app/en/english.module.css";

const links = [
  { href:"/en", label:"Home", Icon:Home },
  { href:"/en/marketplace?view=stores", label:"The Souk", Icon:Store },
  { href:"/en/register?role=seller", label:"Open a stall", Icon:SquarePlus, merchant:true },
  { href:"/en/cart", label:"Cart", Icon:ShoppingBag },
  { href:englishAccountPath, label:"Account", Icon:UserRound },
];

export default function EnglishBottomNav() {
  const path = usePathname();
  const accountHref = englishAccountHref(useCurrentUser());
  return <nav className={s.englishBottomNav} aria-label="Mobile navigation">
    {links.map(({ href, label, Icon, merchant }) => {
      const root = href.split("?")[0];
      const active = path === root || (root !== "/en" && path.startsWith(root + "/"));
      return <a key={href} data-merchant={merchant || undefined} href={href === englishAccountPath ? accountHref : href} aria-current={active ? "page" : undefined} title={href === "/en/cart" ? label : undefined} aria-label={href === "/en/cart" ? label : undefined}><Icon aria-hidden="true" />{label}</a>;
    })}
  </nav>;
}
