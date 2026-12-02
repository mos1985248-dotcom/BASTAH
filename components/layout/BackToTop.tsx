"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowUp } from "lucide-react";
import s from "./footer.module.css";

export default function BackToTop() {
  const [visible, setVisible] = useState(false);
  const arrowRef = useRef<HTMLButtonElement>(null);
  const [side, setSide] = useState<"right" | "left" | "hidden">("right");

  useEffect(() => {
    let frame = 0;
    const position = () => Math.max(0, Math.min(window.scrollY, Math.max(0, document.documentElement.scrollHeight - window.innerHeight)));
    let anchor = position();
    let shown = false;
    const update = () => {
      frame = 0;
      const y = position();
      const delta = y - anchor;
      let next = shown;
      if (y < window.innerHeight) {
        next = false;
        anchor = y;
      } else if (Math.abs(delta) >= 12) {
        next = delta < 0;
        anchor = y;
      }
      if (next !== shown) {
        shown = next;
        setVisible(next);
      }
    };
    const onScroll = () => { if (!frame) frame = window.requestAnimationFrame(update); };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  // Keep the secondary floating control away from the movable Munira portrait.
  useLayoutEffect(() => {
    if (!visible) return;
    const media = window.matchMedia("(max-width: 767px)");
    const launcher = document.getElementById("public-munira-launch");
    const viewport = window.visualViewport;
    const adjust = () => {
      const arrow = arrowRef.current;
      if (!arrow || !media.matches || !launcher) { setSide("right"); return; }
      const a = arrow.getBoundingClientRect();
      const m = launcher.getBoundingClientRect();
      const width = document.documentElement.clientWidth;
      const gap = 12;
      const overlaps = (x: number) =>
        m.width > 0 && m.height > 0 &&
        x < m.right + gap && x + a.width > m.left - gap &&
        a.top < m.bottom + gap && a.bottom > m.top - gap;
      const right = width - 16 - a.width;
      setSide(!overlaps(right) ? "right" : !overlaps(16) ? "left" : "hidden");
    };
    adjust();
    const observer = launcher ? new MutationObserver(adjust) : null;
    if (launcher) observer?.observe(launcher, { attributes: true, attributeFilter: ["style", "data-positioned", "data-dragging", "class"] });
    const resizeObserver = typeof ResizeObserver !== "undefined" ? new ResizeObserver(adjust) : null;
    if (launcher) resizeObserver?.observe(launcher);
    window.addEventListener("resize", adjust);
    media.addEventListener("change", adjust);
    viewport?.addEventListener("resize", adjust);
    viewport?.addEventListener("scroll", adjust);
    return () => {
      observer?.disconnect();
      resizeObserver?.disconnect();
      window.removeEventListener("resize", adjust);
      media.removeEventListener("change", adjust);
      viewport?.removeEventListener("resize", adjust);
      viewport?.removeEventListener("scroll", adjust);
    };
  }, [visible]);

  const scrollToTop = () => {
    document.getElementById("site-top")?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  };

  return visible ? (
    <button ref={arrowRef} data-floating-side={side} type="button" className={s.backToTop} onClick={scrollToTop} aria-label="الصعود إلى أعلى الصفحة" title="الصعود إلى أعلى الصفحة">
      <ArrowUp size={21} aria-hidden="true" />
    </button>
  ) : null;
}
