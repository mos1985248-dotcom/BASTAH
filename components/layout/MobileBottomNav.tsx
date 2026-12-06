"use client";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";
import { uiVars } from "@/components/ui/vars";
import { Home, ShoppingCart, Store, LayoutDashboard, PlusSquare, UserRound, LogOut, X } from "lucide-react";
import type { useCurrentUser } from "@/app/providers";
import { CountBadge } from "./NavIconLinks";
import { HOME_HREF, STORES_HREF } from "./NavLinks";
import s from "./nav.module.css";

type UserState = Pick<ReturnType<typeof useCurrentUser>, "user" | "loading">;

export default function MobileBottomNav({ user, loading, cartCount }: UserState & { cartCount: number }) {
  const pathname = usePathname();
  const router = useRouter();
  const [accountOpen, setAccountOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState("");
  const accountRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  useEffect(() => { setAccountOpen(false); setSignOutError(""); }, [pathname, user?.id]);
  useEffect(() => {
    if (!accountOpen) return;
    const outside = (e: PointerEvent) => {
      if (!accountRef.current?.contains(e.target as Node)) setAccountOpen(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setAccountOpen(false); triggerRef.current?.focus(); }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", escape); };
  }, [accountOpen]);

  async function signOut() {
    setSigningOut(true); setSignOutError("");
    try {
      const { error } = await getSupabaseBrowserClient().auth.signOut();
      if (error) throw error;
      setAccountOpen(false);
      router.replace("/");
      router.refresh();
    } catch {
      setSignOutError("تعذّر تسجيل الخروج. حاول مجددًا.");
    } finally { setSigningOut(false); }
  }
  const active = (href: string) => href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");
  const current = (href: string) => active(href) ? "page" as const : undefined;
  const hasStore = Boolean(user?.store);
  let merchantHref = "/register";
  if (user) {
    merchantHref = "/account";
    if (user.role === "SELLER" && hasStore) merchantHref = "/dashboard";
    if ((user.role === "SELLER" || user.role === "BUYER") && !hasStore) {
      merchantHref = "/dashboard/create-store";
    }
  }

  return (
    <nav aria-label="تنقل الجوال" className={s.bottomNav} style={uiVars}>
      <a href={HOME_HREF} className={s.bottomLink} aria-current={current("/")}>
        <Home size={20} aria-hidden="true" />
        الرئيسية
      </a>
      <a href={STORES_HREF} className={s.bottomLink} aria-current={current("/marketplace") ?? current("/store")}>
        <Store size={20} aria-hidden="true" />
        الممشى
      </a>
      <a href={loading ? undefined : merchantHref} aria-disabled={loading || undefined} className={`${s.bottomLink} ${s.bottomMerchant}`}>
        {hasStore ? <LayoutDashboard size={20} aria-hidden="true" /> : <PlusSquare size={20} aria-hidden="true" />}
        {hasStore ? "لوحة التاجر" : "فتح بسطة"}
      </a>
      <Link prefetch={false} href="/cart" title="السلة" className={s.bottomLink} aria-current={current("/cart")} aria-label={cartCount > 0 ? `السلة، ${cartCount} عناصر` : "السلة"}>
        <span className={s.bottomIcon}>
          <ShoppingCart size={20} aria-hidden="true" />
          {cartCount > 0 && <CountBadge count={cartCount} />}
        </span>
        السلة
      </Link>
      <div ref={accountRef} className={s.bottomAccount}>
        {user && !loading ? (
          <>
            <button ref={triggerRef} type="button" className={s.bottomLink} aria-expanded={accountOpen} aria-controls="mobile-account-menu" aria-current={current("/account")} onClick={() => { setSignOutError(""); setAccountOpen(v => !v); }}>
              <UserRound size={20} aria-hidden="true" />حسابي
            </button>
            {accountOpen && <div id="mobile-account-menu" className={s.bottomAccountMenu} aria-label="خيارات الحساب">
              <div className={s.bottomAccountHead}><strong>حسابي</strong><button type="button" aria-label="إغلاق قائمة الحساب" onClick={() => { setAccountOpen(false); triggerRef.current?.focus(); }}><X size={18}/></button></div>
              {user.role === "SELLER" && <Link prefetch={false} href={hasStore ? "/dashboard" : "/dashboard/create-store"} className={s.bottomAccountItem} onClick={() => setAccountOpen(false)}><Store size={19} aria-hidden="true"/>{hasStore ? "بسطتك" : "فتح بسطة"}</Link>}
              <Link prefetch={false} href="/account" className={s.bottomAccountItem} onClick={() => setAccountOpen(false)}><UserRound size={19} aria-hidden="true"/>حسابي الشخصي</Link>
              <button type="button" disabled={signingOut} className={`${s.bottomAccountItem} ${s.bottomAccountLogout}`} onClick={signOut}><LogOut size={19} aria-hidden="true"/>{signingOut ? "جاري تسجيل الخروج..." : "تسجيل الخروج"}</button>
              {signOutError && <p role="alert" className={s.bottomAccountError}>{signOutError}</p>}
            </div>}
          </>
        ) : loading ? (
          <button type="button" disabled className={s.bottomLink}><UserRound size={20} aria-hidden="true"/>حسابي</button>
        ) : (
          <Link prefetch={false} href="/login" className={s.bottomLink}><UserRound size={20} aria-hidden="true"/>حسابي</Link>
        )}
      </div>
    </nav>
  );
}
