"use client";

import Image from "next/image";
import { Volume2, VolumeX, X } from "lucide-react";
import type { publicMuniraCopy } from "./public-copy";
import { useMuniraWelcome } from "./useMuniraWelcome";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent, type MouseEvent } from "react";
import {
  absolutePosition, clampPoint, launcherLimits, nonOverlappingPosition, readRelativePosition, relativePosition,
  type Bounds, type Point,
} from "./launcher-position";
import s from "./public-munira-launcher.module.css";

const MOBILE = "(max-width: 767px)";
const MOTION = "(min-width: 1024px) and (prefers-reduced-motion: no-preference)";
const NAV = 'nav[aria-label="تنقل الجوال"], nav[aria-label="Mobile navigation"]';
const ZONES = "[data-munira-clear], [data-checkout-payment] :is(button, a, input, select, textarea)";
const STORAGE = "bastah.munira.position.v1";
const HINT = "bastah.munira.drag-hint.v1";
const DRAG_THRESHOLD = 7;
const HINT_SIZE = { width: 165, height: 26 };
let hintShownInDocument = false;
const storage = {
  get(key: string) { try { return localStorage.getItem(key); } catch { return null; } },
  set(key: string, value: string) { try { localStorage.setItem(key, value); } catch { /* Keep in-memory behavior. */ } },
};

type Gesture = { id: number; start: Point; origin: Point; moved: boolean; latest: Point };
type Locale = keyof typeof publicMuniraCopy;
type LauncherProps = {
  onOpen: () => void; copy: (typeof publicMuniraCopy)[Locale];
  locale: Locale; travel: boolean; welcomeAllowed: boolean;
};

function geometry(button: HTMLButtonElement) {
  const mobile = window.matchMedia(MOBILE).matches;
  const vp = window.visualViewport;
  const left = vp?.offsetLeft ?? 0, top = vp?.offsetTop ?? 0;
  const right = left + (vp?.width ?? document.documentElement.clientWidth);
  const bottom = top + (vp?.height ?? window.innerHeight);
  const header = document.querySelector("header")?.getBoundingClientRect();
  const nav = document.querySelector(NAV)?.getBoundingClientRect();
  const bound = mobile ? (nav && nav.height > 0 && nav.top >= top ? Math.min(bottom, nav.top) : bottom - 72) : bottom;
  const viewport = { left, right, top: header && header.top <= top + 10 ? Math.max(top, header.bottom) : top, bottom: bound };
  const { width, height } = button.getBoundingClientRect();
  const size = { width, height };
  return { mobile, size, viewport, limits: launcherLimits(viewport, size), bottom };
}

function obstacles(): Bounds[] {
  return Array.from(document.querySelectorAll<HTMLElement>(ZONES))
    .map(el => el.getBoundingClientRect())
    .filter(rect => rect.width && rect.height && rect.bottom > 0 && rect.top < window.innerHeight);
}

function pointsEqual(a: Point | null, b: Point | null) {
  return a?.x === b?.x && a?.y === b?.y;
}

export default function PublicMuniraLauncher({ onOpen, copy, locale, travel, welcomeAllowed }: LauncherProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const dock = useRef<HTMLDivElement>(null);
  const welcome = useMuniraWelcome(welcomeAllowed);
  const gesture = useRef<Gesture | null>(null);
  const suppressClick = useRef(false);
  const preferred = useRef<Record<"mobile" | "desktop", Point | null>>({ mobile: null, desktop: null });
  const [position, setPosition] = useState<Point | null>(null);
  const [hintPosition, setHintPosition] = useState<Point | null>(null);
  const [hint, setHint] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [dragging, setDragging] = useState(false);
  const welcomeVisible = useRef(welcome.visible);
  const hintVisible = useRef(false);

  const place = useCallback((button: HTMLButtonElement, point?: Point, hideHint = false) => {
    const { mobile, size, viewport, limits, bottom } = geometry(button);
    const shell = dock.current;
    const manual = preferred.current[mobile ? "mobile" : "desktop"];
    const scroller = document.scrollingElement ?? document.documentElement;
    const scrollRange = scroller.scrollHeight - window.innerHeight;
    const animate = !point && !manual && travel && window.matchMedia(MOTION).matches && scrollRange > 0;
    const alignLeft = (locale === "ar") !== (mobile
      ? !!document.querySelector("[data-checkout-payment]")
      : !!document.querySelector("[data-product-detail]"));
    const naturalY = mobile ? bottom - 82 - size.height : viewport.bottom - 16 - size.height;
    const scrollRatio = scrollRange > 0 ? Math.min(1, Math.max(0, scroller.scrollTop / scrollRange)) : 0;
    const desired = point ?? (manual ? absolutePosition(manual, limits) : {
      x: alignLeft ? viewport.left + 16 : viewport.right - 16 - size.width,
      y: animate ? viewport.top + 16 + (naturalY - viewport.top - 16) * scrollRatio : naturalY,
    });
    const protectedZones = obstacles();
    const next = nonOverlappingPosition(desired, size, limits, protectedZones);
    setBlocked(!next);
    setPosition(previous => next && !pointsEqual(previous, next) ? next : previous);
    if (shell) {
      if (animate && next) {
        shell.dataset.travel = "true";
        shell.style.setProperty("--munira-desktop-top", next.y + "px");
      } else {
        delete shell.dataset.travel;
      }
    }
    const tip = next && !hideHint && !welcomeVisible.current && (!hintShownInDocument || hintVisible.current)
      ? nonOverlappingPosition({ x: next.x, y: next.y - HINT_SIZE.height - 12 }, HINT_SIZE, launcherLimits(viewport, HINT_SIZE),
        [...protectedZones, { left: next.x, right: next.x + size.width, top: next.y, bottom: next.y + size.height }])
      : null;
    setHintPosition(previous => pointsEqual(previous, tip) ? previous : tip);
  }, [travel, locale]);

  useEffect(() => {
    preferred.current.mobile = readRelativePosition(storage.get(STORAGE + ".mobile"));
    preferred.current.desktop = readRelativePosition(storage.get(STORAGE + ".desktop"));
    if (storage.get(HINT)) hintShownInDocument = true;
    const mobile = window.matchMedia(MOBILE), motion = window.matchMedia(MOTION);
    const vp = window.visualViewport;
    let frame = 0;
    const reposition = () => {
      frame = 0;
      if (buttonRef.current && !gesture.current?.moved) place(buttonRef.current);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(reposition); };
    let watched: Element[] = [];
    const resize = typeof ResizeObserver !== "undefined" ? new ResizeObserver(schedule) : null;
    function refreshObservedElements() {
      const current = Array.from(document.querySelectorAll(`${ZONES}, ${NAV}, header`));
      if (current.length === watched.length && current.every((node, i) => node === watched[i])) return;
      watched.forEach(node => resize?.unobserve(node));
      watched = current;
      watched.forEach(node => resize?.observe(node));
      schedule();
    }
    refreshObservedElements();
    resize?.observe(document.body);
    const mutation = typeof MutationObserver !== "undefined" ? new MutationObserver(refreshObservedElements) : null;
    mutation?.observe(document.body, { childList: true, subtree: true });
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    mobile.addEventListener("change", schedule);
    motion.addEventListener("change", schedule);
    vp?.addEventListener("resize", schedule);
    vp?.addEventListener("scroll", schedule);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      mobile.removeEventListener("change", schedule);
      motion.removeEventListener("change", schedule);
      vp?.removeEventListener("resize", schedule);
      vp?.removeEventListener("scroll", schedule);
      resize?.disconnect();
      mutation?.disconnect();
    };
  }, [place]);

  useEffect(() => {
    welcomeVisible.current = welcome.visible;
    if (buttonRef.current && !gesture.current?.moved) place(buttonRef.current);
  }, [welcome.visible, place]);

  useEffect(() => {
    if ((!welcome.visible && !hintPosition) || blocked || hintShownInDocument) return;
    // Keep the tip in the greeting if shown, rather than stack two floating cards.
    const timer = window.setTimeout(() => {
      if (hintShownInDocument) return;
      hintShownInDocument = true;
      hintVisible.current = true;
      storage.set(HINT, "1");
      setHint(true);
    }, 1250);
    return () => window.clearTimeout(timer);
  }, [hintPosition, blocked, welcome.visible]);

  useEffect(() => {
    if (!hint) return;
    const timer = window.setTimeout(() => { hintVisible.current = false; setHint(false); }, 5500);
    return () => window.clearTimeout(timer);
  }, [hint]);

  function clearHint() {
    hintShownInDocument = true;
    hintVisible.current = false;
    storage.set(HINT, "1");
    setHint(false);
  }

  function start(event: PointerEvent<HTMLButtonElement>) {
    if (!event.isPrimary || event.button !== 0 || gesture.current) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const origin = { x: rect.left, y: rect.top };
    suppressClick.current = false;
    gesture.current = { id: event.pointerId, start: { x: event.clientX, y: event.clientY }, origin, moved: false, latest: origin };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function move(event: PointerEvent<HTMLButtonElement>) {
    const active = gesture.current;
    if (!active || active.id !== event.pointerId) return;
    const dx = event.clientX - active.start.x, dy = event.clientY - active.start.y;
    if (!active.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
    if (!active.moved) {
      clearHint();
      welcome.dismiss();
      setDragging(true);
    }
    active.moved = true;
    suppressClick.current = true;
    active.latest = { x: active.origin.x + dx, y: active.origin.y + dy };
    place(event.currentTarget, active.latest, true);
  }

  function finish(event: PointerEvent<HTMLButtonElement>, cancelled = false) {
    const active = gesture.current;
    if (!active || active.id !== event.pointerId) return;
    if (!cancelled) move(event);
    if (active.moved && !cancelled) {
      const { mobile, limits, size } = geometry(event.currentTarget);
      const key = mobile ? "mobile" : "desktop";
      const landed = nonOverlappingPosition(active.latest, size, limits, obstacles()) ?? clampPoint(active.latest, limits);
      preferred.current[key] = relativePosition(landed, limits);
      storage.set(STORAGE + "." + key, JSON.stringify(preferred.current[key]));
    }
    suppressClick.current = active.moved || cancelled;
    gesture.current = null;
    setDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    place(event.currentTarget);
  }

  function click(event: MouseEvent<HTMLButtonElement>) {
    // Keyboard and programmatic entry points continue to activate normally.
    if (suppressClick.current && event.detail !== 0) {
      suppressClick.current = false;
      event.preventDefault();
      return;
    }
    suppressClick.current = false;
    clearHint();
    welcome.dismiss();
    onOpen();
  }

  const xy = (p: Point) => ({ "--munira-x": p.x + "px", "--munira-y": p.y + "px" }) as CSSProperties;
  return (
    <div ref={dock} className={s.dock} dir={locale === "en" ? "ltr" : "rtl"}>
      <button id="public-munira-launch" ref={buttonRef} type="button" className={s.launch}
        style={position ? xy(position) : undefined} data-blocked={blocked ? "true" : undefined}
        aria-hidden={blocked || undefined} tabIndex={blocked ? -1 : undefined} data-positioned={position ? "true" : undefined}
        data-dragging={dragging ? "true" : undefined} aria-label={copy.label} title={copy.label} aria-haspopup="dialog"
        onPointerDown={start} onPointerMove={move} onPointerUp={event => finish(event)}
        onPointerCancel={event => finish(event, true)} onLostPointerCapture={event => finish(event, true)} onClick={click}>
        <span className={s.desktop}>{copy.label}</span>
        <Image className={s.avatar} src="/images/munira-avatar.png" width={48} height={48} alt="" draggable={false} />
      </button>
      {hint && hintPosition && !blocked && !welcome.visible && <span className={s.dragHint} data-munira-drag-hint style={xy(hintPosition)} role="status">
        {locale === "ar" ? "يمكن سحب أيقونة منيرة" : "Drag to move Munira"}
      </span>}
      {welcome.visible && !blocked && <aside className={s.welcome} data-munira-welcome lang={locale} aria-label={copy.welcomeTitle}>
        <div className={s.welcomeText} role="status"><strong>{copy.welcomeTitle}</strong><p>{copy.welcomeText}</p>
          {hint && <small data-munira-drag-hint>{locale === "ar" ? "يمكن سحب أيقونة منيرة" : "Drag to move Munira"}</small>}
        </div>
        <div className={s.welcomeTools}>
          <button type="button" data-munira-quiet aria-label={copy.welcomeSound} aria-pressed={!welcome.muted} onClick={welcome.toggleMute}>
            {welcome.muted ? <VolumeX size={16} aria-hidden="true" /> : <Volume2 size={16} aria-hidden="true" />}
          </button>
          <button type="button" data-munira-quiet aria-label={copy.dismissWelcome} onClick={() => { welcome.dismiss(); buttonRef.current?.focus({ preventScroll: true }); }}>
            <X size={17} aria-hidden="true" />
          </button>
        </div>
      </aside>}
    </div>
  );
}
