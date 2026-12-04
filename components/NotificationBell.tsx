"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { Bell, ChevronDown, ShoppingBag, CreditCard, Star, Store, Megaphone, Gem, Truck, Check, X, type LucideIcon } from "lucide-react";
import { useNotifications } from "@/hooks/useNotifications";
import nav from "@/components/layout/navctl.module.css";
import s from "./notification-bell.module.css";

const TYPE_ICON: Record<string, LucideIcon> = {
  ORDER: ShoppingBag, PAYMENT: CreditCard, REVIEW: Star, STORE: Store,
  SYSTEM: Megaphone, SUBSCRIPTION: Gem, SHIPPING: Truck,
};
const dateFormat = new Intl.DateTimeFormat("ar-SA", { calendar: "gregory", timeZone: "Asia/Riyadh", hour: "numeric", minute: "2-digit", month: "short", day: "numeric" });

export function NotificationBell({ userId }: { userId: string }) {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const panelId = useId();
  const ref = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const { notifications, unreadCount, loading, error, writeError, markRead, refetch } = useNotifications(userId);

  useEffect(() => {
    if (!open) return;
    closeButton.current?.focus({ preventScroll: true });
    const outside = (e: PointerEvent) => {
      if (e.target instanceof Node && !ref.current?.contains(e.target)) setOpen(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      setOpen(false);
      trigger.current?.focus();
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <div ref={ref} className={s.anchor} dir="rtl">
      <button
        ref={trigger}
        type="button"
        className={`${nav.icon} ${s.trigger}`}
        onClick={() => {
          if (!open) { setExpanded(null); void refetch(); }
          setOpen(!open);
        }}
        aria-label={unreadCount ? `الإشعارات، ${unreadCount} غير مقروءة` : "الإشعارات"}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
      >
        <Bell size={20} strokeWidth={1.8} aria-hidden="true" />
        {unreadCount > 0 && <span className={nav.count} aria-hidden="true">{unreadCount > 99 ? "99+" : unreadCount}</span>}
      </button>
      {open && (
        <section id={panelId} className={s.panel} aria-label="الإشعارات">
          <div className={s.header}>
            <h2 className={s.heading}>الإشعارات</h2>
            {unreadCount > 0 && (
              <button type="button" className={s.textButton} onClick={() => { void markRead(); }}>
                <Check size={15} aria-hidden="true" /> تحديد الكل كمقروء
              </button>
            )}
            <button type="button" ref={closeButton} className={s.close} aria-label="إغلاق الإشعارات" onClick={() => { setOpen(false); trigger.current?.focus(); }}>
              <X size={18} aria-hidden="true" />
            </button>
          </div>
          <div className={s.scroll}>
            {loading && <p role="status" className={s.state}>جارٍ تحميل الإشعارات…</p>}
            {error && <div role="status" className={s.state}>تعذّر تحميل الإشعارات. <button type="button" className={s.textButton} onClick={() => { void refetch(); }}>حاول مرة أخرى</button></div>}
            {writeError && <p role="status" className={s.state}>تعذّر تحديث حالة القراءة. حاول مرة أخرى.</p>}
            {!loading && !error && notifications.length === 0 && <p className={s.state}>لا توجد إشعارات حتى الآن.</p>}
            {notifications.length > 0 && (
              <ul className={s.list}>
                {notifications.map((n, index) => {
                  const Icon = TYPE_ICON[n.type] ?? Bell;
                  const isExpanded = expanded === n.id;
                  const detailId = `${panelId}-${index}`;
                  return (
                    <li key={n.id} className={n.isRead ? s.row : `${s.row} ${s.unread}`}>
                      <button type="button" aria-expanded={isExpanded} aria-controls={isExpanded ? detailId : undefined} className={s.item} onClick={() => {
                        setExpanded(isExpanded ? null : n.id);
                        if (!isExpanded && !n.isRead) void markRead([n.id]);
                      }}>
                        <span className={s.icon}><Icon size={18} aria-hidden="true" /></span>
                        <span className={s.summary}>
                          <span className={s.title} dir="auto">{n.titleAr}</span>
                          <time dateTime={n.createdAt}>{dateFormat.format(new Date(n.createdAt))}</time>
                        </span>
                        {!n.isRead && <span className={s.dot} aria-label="غير مقروء" />}
                        <ChevronDown className={s.chevron} size={17} aria-hidden="true" />
                      </button>
                      {isExpanded && <div id={detailId} className={s.details}>
                        <p dir="auto">{n.bodyAr}</p>
                        {n.action && <Link prefetch={false} href={n.action.href} className={s.action} onClick={() => setOpen(false)}>{n.action.label}</Link>}
                      </div>}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
