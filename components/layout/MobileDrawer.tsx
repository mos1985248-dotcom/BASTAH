"use client";

import Image from "next/image";
import { useEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import { Search, X } from "lucide-react";
import s from "./mobile-drawer.module.css";

function PalmFrond({ className }: { className?: string }) {
  return (
    <svg className={className} width="58" height="24" viewBox="0 0 58 24" fill="none" stroke="currentColor" strokeWidth="1.15" strokeLinecap="round" aria-hidden="true">
      <path d="M3 20C17 14 36 10 55 10M11 17C9 12 7 9 3 7m16 8c-1-5-4-9-9-12m17 10C25 8 22 5 17 2m18 10C33 8 30 5 26 3m17 8c-2-3-4-5-8-7m16 6c-2-2-4-3-7-4M11 17c5 2 10 2 15 1m-7-3c5 2 10 2 16 0m-8-2c6 1 11 1 16-1m-8 0c5 1 9 1 14-1" />
    </svg>
  );
}

export default function MobileDrawer({ id, english = false, children, onClose, onSearch }: {
  id: string;
  english?: boolean;
  children: ReactNode;
  onClose: () => void;
  onSearch: () => void;
}) {
  const close = useRef<HTMLButtonElement>(null);

  function keepFocus(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "Tab" || !window.matchMedia("(max-width: 767px)").matches) return;
    const controls = Array.from(event.currentTarget.querySelectorAll<HTMLElement>("a[href], button:not(:disabled)"))
      .filter((control) => control.tabIndex >= 0 && control.getClientRects().length > 0);
    const first = controls[0];
    const last = controls.at(-1);
    const next = event.shiftKey && event.target === first ? last
      : !event.shiftKey && event.target === last ? first : undefined;
    if (next) {
      event.preventDefault();
      next.focus();
    }
  }

  useEffect(() => {
    const mobile = window.matchMedia("(max-width: 767px)");
    const previous = document.body.style.overflow;
    const toggleScroll = () => {
      document.body.style.overflow = mobile.matches ? "hidden" : previous;
      if (mobile.matches) close.current?.focus({ preventScroll: true });
    };
    toggleScroll();
    mobile.addEventListener("change", toggleScroll);
    return () => {
      document.body.style.overflow = previous;
      mobile.removeEventListener("change", toggleScroll);
    };
  }, []);

  return (
    <div id={id} className={s.panel} dir={english ? "ltr" : "rtl"} data-english={english || undefined} onKeyDown={keepFocus}>
      <div className={s.inner}>
        <div className={s.heading}>
          <button ref={close} type="button" onClick={onClose} aria-label={english ? "Close menu" : "إغلاق القائمة"}>
            <X size={21} aria-hidden="true" />
          </button>
          <a href={english ? "/en" : "/"} aria-label={english ? "Bastah Mart home" : "بسطة مارت — الصفحة الرئيسية"} className={s.logo}>
            <Image src="/images/logo-icon.png" alt="" width={48} height={48} />
          </a>
          <button type="button" onClick={onSearch} aria-label={english ? "Open search" : "البحث"}>
            <Search size={20} aria-hidden="true" />
          </button>
        </div>
        <div className={s.ornament} aria-hidden="true"><PalmFrond /><PalmFrond /></div>
        {children}
        <div className={s.corners} aria-hidden="true"><PalmFrond /><PalmFrond /></div>
      </div>
    </div>
  );
}
