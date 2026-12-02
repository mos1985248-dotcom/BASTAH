"use client";

import Image from "next/image";
import { MessageCircle } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent, type MouseEvent } from "react";
import s from "./public-munira-launcher.module.css";

type Point = { x: number; y: number };
type Gesture = { id: number; start: Point; origin: Point; moved: boolean };

const MOBILE = "(max-width: 767px)";
const GAP = 10;
const DRAG_THRESHOLD = 7;

function clampPosition(button: HTMLButtonElement, point: Point): Point {
  const viewport = window.visualViewport;
  const left = viewport?.offsetLeft ?? 0;
  const top = viewport?.offsetTop ?? 0;
  const right = left + (viewport?.width ?? document.documentElement.clientWidth);
  const bottom = top + (viewport?.height ?? window.innerHeight);
  const nav = document.querySelector<HTMLElement>('nav[aria-label="تنقل الجوال"]');
  const navRect = nav?.getBoundingClientRect();
  const boundary = navRect && navRect.height > 0 && navRect.top >= top
    ? Math.min(bottom, navRect.top)
    : bottom - 72;
  const rect = button.getBoundingClientRect();
  const minX = left + GAP;
  const minY = top + GAP;
  const maxX = Math.max(minX, right - rect.width - GAP);
  const maxY = Math.max(minY, boundary - rect.height - GAP);
  return {
    x: Math.round(Math.min(maxX, Math.max(minX, point.x))),
    y: Math.round(Math.min(maxY, Math.max(minY, point.y))),
  };
}

// On the marketplace, keep search and filter controls entirely unobstructed.
function clearMarketplaceControls(button: HTMLButtonElement, point: Point): Point | null {
  const desired = clampPosition(button, point);
  const zones = Array.from(document.querySelectorAll<HTMLElement>("[data-munira-clear]"));
  if (!zones.length) return desired;
  const rect = button.getBoundingClientRect();
  const viewport = window.visualViewport;
  const top = viewport?.offsetTop ?? 0;
  const bottom = top + (viewport?.height ?? window.innerHeight);
  const nav = document.querySelector<HTMLElement>('nav[aria-label="تنقل الجوال"]');
  const navRect = nav?.getBoundingClientRect();
  const boundary = navRect && navRect.height > 0 && navRect.top >= top ? Math.min(bottom, navRect.top) : bottom - 72;
  const header = document.querySelector("header");
  const headerRect = header?.getBoundingClientRect();
  const minY = Math.max(top, headerRect && headerRect.top <= top + GAP ? headerRect.bottom : top) + GAP;
  const maxY = boundary - rect.height - GAP;
  const obstacles = zones.map(zone => zone.getBoundingClientRect()).filter(zone => zone.width > 0 && zone.height > 0);
  const safe = (p: Point) => p.y >= minY && p.y <= maxY &&
    obstacles.every(zone => p.x + rect.width + GAP <= zone.left || p.x >= zone.right + GAP ||
      p.y + rect.height + GAP <= zone.top || p.y >= zone.bottom + GAP);
  const candidates = [desired, { x: desired.x, y: minY }, { x: desired.x, y: maxY }];
  for (const zone of obstacles) {
    candidates.push({ x: desired.x, y: Math.floor(zone.top - rect.height - GAP) });
    candidates.push({ x: desired.x, y: Math.ceil(zone.bottom + GAP) });
  }
  return candidates.filter(safe).sort((a, b) => Math.abs(a.y - desired.y) - Math.abs(b.y - desired.y))[0] ?? null;
}

export default function PublicMuniraLauncher({ onOpen }: { onOpen: () => void }) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const suppressClick = useRef(false);
  const [position, setPosition] = useState<Point | null>(null);
  const [dragging, setDragging] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const preferredPosition = useRef<Point | null>(null);

  const place = useCallback((button: HTMLButtonElement, preferred: Point) => {
    const next = clearMarketplaceControls(button, preferred);
    setBlocked(next === null);
    if (next) setPosition(previous => previous && previous.x === next.x && previous.y === next.y ? previous : next);
  }, []);

  useEffect(() => {
    const media = window.matchMedia(MOBILE);
    const viewport = window.visualViewport;
    const constrain = () => {
      const button = buttonRef.current;
      if (!button) return;
      if (!media.matches) {
        gesture.current = null;
        suppressClick.current = false;
        setDragging(false);
        setPosition(null);
        setBlocked(false);
        preferredPosition.current = null;
        return;
      }
      const rect = button.getBoundingClientRect();
      preferredPosition.current ??= { x: rect.left, y: rect.top };
      place(button, preferredPosition.current);
    };
    let frame = 0;
    let zones = Array.from(document.querySelectorAll<HTMLElement>("[data-munira-clear]"));
    const schedule = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => { frame = 0; constrain(); });
    };
    const onScroll = () => { if (zones.length) schedule(); };
    constrain();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", constrain);
    media.addEventListener("change", constrain);
    viewport?.addEventListener("resize", constrain);
    viewport?.addEventListener("scroll", constrain);
    const nav = document.querySelector<HTMLElement>('nav[aria-label="تنقل الجوال"]');
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(constrain) : null;
    if (nav) observer?.observe(nav);
    zones.forEach(zone => observer?.observe(zone));
    // Storefront products can mount after the initial loading shell. Track newly
    // mounted protected regions so the floating portrait never covers their cards.
    const mutation = typeof MutationObserver !== "undefined" ? new MutationObserver(() => {
      const next = Array.from(document.querySelectorAll<HTMLElement>("[data-munira-clear]"));
      if (next.length === zones.length && next.every((zone, index) => zone === zones[index])) return;
      zones.forEach(zone => observer?.unobserve(zone));
      zones = next;
      zones.forEach(zone => observer?.observe(zone));
      schedule();
    }) : null;
    mutation?.observe(document.body, { childList: true, subtree: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", constrain);
      media.removeEventListener("change", constrain);
      viewport?.removeEventListener("resize", constrain);
      viewport?.removeEventListener("scroll", constrain);
      observer?.disconnect();
      mutation?.disconnect();
    };
  }, [place]);

  function start(event: PointerEvent<HTMLButtonElement>) {
    if (!window.matchMedia(MOBILE).matches || !event.isPrimary || event.button !== 0 || gesture.current) return;
    const rect = event.currentTarget.getBoundingClientRect();
    suppressClick.current = false;
    gesture.current = { id: event.pointerId, start: { x: event.clientX, y: event.clientY }, origin: { x: rect.left, y: rect.top }, moved: false };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function move(event: PointerEvent<HTMLButtonElement>) {
    const active = gesture.current;
    if (!active || active.id !== event.pointerId) return;
    const dx = event.clientX - active.start.x;
    const dy = event.clientY - active.start.y;
    if (!active.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
    active.moved = true;
    suppressClick.current = true;
    setDragging(true);
    preferredPosition.current = clampPosition(event.currentTarget, { x: active.origin.x + dx, y: active.origin.y + dy });
    place(event.currentTarget, preferredPosition.current);
  }

  function finish(event: PointerEvent<HTMLButtonElement>, cancelled = false) {
    const active = gesture.current;
    if (!active || active.id !== event.pointerId) return;
    if (!cancelled) move(event);
    suppressClick.current = active.moved || cancelled;
    gesture.current = null;
    setDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  }

  function click(event: MouseEvent<HTMLButtonElement>) {
    // Keyboard and the existing home showcase's programmatic click remain accessible.
    if (suppressClick.current && event.detail !== 0) {
      suppressClick.current = false;
      event.preventDefault();
      return;
    }
    suppressClick.current = false;
    onOpen();
  }

  const style = position ? { "--munira-x": position.x + "px", "--munira-y": position.y + "px" } as CSSProperties : undefined;
  return (
    <button id="public-munira-launch" ref={buttonRef} type="button" className={s.launch}
      style={style} data-blocked={blocked ? "true" : undefined} aria-hidden={blocked || undefined} tabIndex={blocked ? -1 : undefined} data-positioned={position ? "true" : undefined} data-dragging={dragging ? "true" : undefined}
      aria-label="اسأل منيرة" title="اسأل منيرة" aria-haspopup="dialog"
      onPointerDown={start} onPointerMove={move} onPointerUp={event => finish(event)}
      onPointerCancel={event => finish(event, true)} onLostPointerCapture={event => finish(event, true)}
      onClick={click}>
      <span className={s.desktop}><MessageCircle size={21} aria-hidden="true"/>اسأل منيرة</span>
      <Image className={s.avatar} src="/images/munira-avatar.png" width={48} height={48} alt="" draggable={false} />
    </button>
  );
}
