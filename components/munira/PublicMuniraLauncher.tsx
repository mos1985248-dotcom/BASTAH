"use client";

import Image from "next/image";
import { MessageCircle } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent, type MouseEvent } from "react";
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

export default function PublicMuniraLauncher({ onOpen }: { onOpen: () => void }) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const suppressClick = useRef(false);
  const [position, setPosition] = useState<Point | null>(null);
  const [dragging, setDragging] = useState(false);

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
        return;
      }
      setPosition(previous => {
        const rect = button.getBoundingClientRect();
        const next = clampPosition(button, previous ?? { x: rect.left, y: rect.top });
        if (previous && next.x === previous.x && next.y === previous.y) return previous;
        return next;
      });
    };
    constrain();
    window.addEventListener("resize", constrain);
    media.addEventListener("change", constrain);
    viewport?.addEventListener("resize", constrain);
    viewport?.addEventListener("scroll", constrain);
    const nav = document.querySelector<HTMLElement>('nav[aria-label="تنقل الجوال"]');
    const observer = nav && typeof ResizeObserver !== "undefined" ? new ResizeObserver(constrain) : null;
    if (nav) observer?.observe(nav);
    return () => {
      window.removeEventListener("resize", constrain);
      media.removeEventListener("change", constrain);
      viewport?.removeEventListener("resize", constrain);
      viewport?.removeEventListener("scroll", constrain);
      observer?.disconnect();
    };
  }, []);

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
    setPosition(clampPosition(event.currentTarget, { x: active.origin.x + dx, y: active.origin.y + dy }));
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
      style={style} data-positioned={position ? "true" : undefined} data-dragging={dragging ? "true" : undefined}
      aria-label="اسأل منيرة" title="اسأل منيرة" aria-haspopup="dialog"
      onPointerDown={start} onPointerMove={move} onPointerUp={event => finish(event)}
      onPointerCancel={event => finish(event, true)} onLostPointerCapture={event => finish(event, true)}
      onClick={click}>
      <span className={s.desktop}><MessageCircle size={21} aria-hidden="true"/>اسأل منيرة</span>
      <Image className={s.avatar} src="/images/munira-avatar.png" width={48} height={48} alt="" draggable={false} />
    </button>
  );
}
