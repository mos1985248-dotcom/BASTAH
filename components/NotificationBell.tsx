"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { Bell, ChevronDown, ShoppingBag, CreditCard, Star, Store, Megaphone, Gem, Truck, Check, X, type LucideIcon } from "lucide-react";
import { useNotifications } from "@/hooks/useNotifications";
import { englishNotificationAction, privateSupportRequestHref } from "@/lib/i18n/notification-en";
import nav from "@/components/layout/navctl.module.css";
import s from "./notification-bell.module.css";

const TYPE_ICON: Record<string, LucideIcon> = {
  ORDER: ShoppingBag, PAYMENT: CreditCard, REVIEW: Star, STORE: Store,
  SYSTEM: Megaphone, SUBSCRIPTION: Gem, SHIPPING: Truck,
};
const dateOptions = { calendar: "gregory", timeZone: "Asia/Riyadh", hour: "numeric", minute: "2-digit", month: "short", day: "numeric" } as const;
const dateAr = new Intl.DateTimeFormat("ar-SA-u-nu-latn", dateOptions);
const dateEn = new Intl.DateTimeFormat("en-GB", dateOptions);

const copy = {
  ar: {
    heading: "الإشعارات", markAll: "تحديد الكل كمقروء", close: "إغلاق الإشعارات",
    loading: "جارٍ تحميل الإشعارات…", loadError: "تعذّر تحميل الإشعارات.", retry: "حاول مرة أخرى",
    writeError: "تعذّر تحديث حالة القراءة. حاول مرة أخرى.", empty: "لا توجد إشعارات حتى الآن.",
    unread: "غير مقروء", count: (n: number) => `الإشعارات، ${n} غير مقروءة`,
  },
  en: {
    heading: "Notifications", markAll: "Mark all as read", close: "Close notifications",
    loading: "Loading notifications…", loadError: "Could not load notifications.", retry: "Try again",
    writeError: "Could not save read status. Try again.", empty: "No notifications yet.",
    unread: "Unread", count: (n: number) => `Notifications, ${n} unread`,
  },
};

export function NotificationBell({ userId, locale = "ar", inAccount = false }: {
  userId: string; locale?: "ar" | "en"; inAccount?: boolean;
}) {
  const labels = copy[locale];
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
    <div ref={ref} className={inAccount ? `${s.anchor} ${s.accountAnchor}` : s.anchor} dir={locale === "ar" ? "rtl" : "ltr"}>
      <button
        ref={trigger}
        type="button"
        className={`${nav.icon} ${s.trigger}`}
        onClick={() => {
          if (!open) { setExpanded(null); void refetch(); }
          setOpen(!open);
        }}
        aria-label={unreadCount ? labels.count(unreadCount) : labels.heading}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
      >
        <Bell size={20} strokeWidth={1.8} aria-hidden="true" />
        {unreadCount > 0 && <span className={nav.count} aria-hidden="true">{unreadCount > 99 ? "99+" : unreadCount}</span>}
      </button>
      {open && (
        <section id={panelId} className={s.panel} aria-label={labels.heading}>
          <div className={s.header}>
            <h2 className={s.heading}>{labels.heading}</h2>
            {unreadCount > 0 && (
              <button type="button" className={s.textButton} onClick={() => { void markRead(); }}>
                <Check size={15} aria-hidden="true" /> {labels.markAll}
              </button>
            )}
            <button type="button" ref={closeButton} className={s.close} aria-label={labels.close} onClick={() => { setOpen(false); trigger.current?.focus(); }}>
              <X size={18} aria-hidden="true" />
            </button>
          </div>
          <div className={s.scroll}>
            {loading && <p role="status" className={s.state}>{labels.loading}</p>}
            {error && <div role="status" className={s.state}>{labels.loadError} <button type="button" className={s.textButton} onClick={() => { void refetch(); }}>{labels.retry}</button></div>}
            {writeError && <p role="status" className={s.state}>{labels.writeError}</p>}
            {!loading && !error && notifications.length === 0 && <p className={s.state}>{labels.empty}</p>}
            {notifications.length > 0 && (
              <ul className={s.list}>
                {notifications.map((n, index) => {
                  const Icon = TYPE_ICON[n.type] ?? Bell;
                  const isExpanded = expanded === n.id;
                  const detailId = `${panelId}-${index}`;
                  const support = locale === "en" && !!privateSupportRequestHref(n.action?.href);
                  const title = locale === "ar" ? n.titleAr : n.titleEn || (support ? "New reply to your support request" : n.titleAr);
                  const body = locale === "ar" ? n.bodyAr : n.bodyEn || (support ? "Open your support request to read the reply." : n.bodyAr);
                  const action = n.action && (locale === "en" ? englishNotificationAction(n.action) : n.action);
                  return (
                    <li key={n.id} className={n.isRead ? s.row : `${s.row} ${s.unread}`}>
                      <button type="button" aria-expanded={isExpanded} aria-controls={isExpanded ? detailId : undefined} className={s.item} onClick={() => {
                        setExpanded(isExpanded ? null : n.id);
                        if (!isExpanded && !n.isRead) void markRead([n.id]);
                      }}>
                        <span className={s.icon}><Icon size={18} aria-hidden="true" /></span>
                        <span className={s.summary}>
                          <span className={s.title} dir="auto">{title}</span>
                          <time dateTime={n.createdAt}>{(locale === "en" ? dateEn : dateAr).format(new Date(n.createdAt))}</time>
                        </span>
                        {!n.isRead && <span className={s.dot} aria-label={labels.unread} />}
                        <ChevronDown className={s.chevron} size={17} aria-hidden="true" />
                      </button>
                      {isExpanded && <div id={detailId} className={s.details}>
                        <p dir="auto">{body}</p>
                        {action && <Link prefetch={false} href={action.href} className={s.action} onClick={() => setOpen(false)}>{action.label}</Link>}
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
