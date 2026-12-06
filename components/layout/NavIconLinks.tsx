// components/layout/NavIconLinks.tsx
"use client";
import { useEffect, useState } from "react";
import { ShoppingCart, Heart } from "lucide-react";
import { useGuestCart } from "@/lib/guest-cart";
import Link from "next/link";
import { loadNavCounts, subscribeNavCounts, clearNavCounts } from "@/lib/nav-counts";
import s from "./navctl.module.css";

export function useNavCounts(userId: string | undefined) {
  const guestLines = useGuestCart();
  const [cartCount, setCartCount] = useState(0);
  const [favCount, setFavCount] = useState(0);

  useEffect(() => {
    let active=true,request=0;
    if(!userId){clearNavCounts();setCartCount(0);setFavCount(0);return;}
    const refresh=()=>{const seq=++request;loadNavCounts(userId).then(d=>{if(active&&seq===request){setCartCount(d.cartCount);setFavCount(d.favCount);}}).catch(()=>{});};
    refresh();
    const unsubscribe=subscribeNavCounts(refresh);
    return()=>{active=false;unsubscribe();};
  }, [userId]);

  return { cartCount: userId ? cartCount : guestLines.length, favCount };
}

export default function NavIconLinks({ cartCount, favCount }: ReturnType<typeof useNavCounts>) {
  return (
    <div className={s.iconRow}>
      <Link
        href="/cart" prefetch={false} title="السلة"
        className={`${s.icon} basita-nav-icon`}
        aria-label={cartCount > 0 ? `السلة، ${cartCount} عناصر` : "السلة"}
      >
        <ShoppingCart aria-hidden="true" size={20} strokeWidth={1.8} />
        {cartCount > 0 && <CountBadge count={cartCount} />}
      </Link>
      <Link
        href="/favorites" prefetch={false} title="المفضلة"
        className={`${s.icon} basita-nav-icon basita-fav-icon`}
        aria-label={favCount > 0 ? `المفضلة، ${favCount} عناصر` : "المفضلة"}
      >
        <Heart aria-hidden="true" size={20} strokeWidth={1.8} fill={favCount > 0 ? "currentColor" : "none"} />
        {favCount > 0 && <CountBadge count={favCount} />}
      </Link>
    </div>
  );
}

export function CountBadge({ count }: { count: number }) {
  return <span className={s.count}>{count > 9 ? "9+" : count}</span>;
}
