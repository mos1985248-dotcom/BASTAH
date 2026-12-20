"use client";

import { useEffect, useRef, type ReactNode } from "react";
import styles from "./homeReveal.module.css";

const sectionSelector = "[data-section-reveal]";

export default function RevealOnScroll({ children }: { children: ReactNode }) {
  const scope = useRef<HTMLDivElement>(null);
  const revealed = useRef(new WeakSet<Element>());

  useEffect(() => {
    const root = scope.current;
    if (!root || !window.IntersectionObserver) return;

    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sections = Array.from(root.querySelectorAll<HTMLElement>(sectionSelector));
    const observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting || !(target instanceof HTMLElement)) continue;
        observer.unobserve(target);
        if (revealed.current.has(target)) continue;
        revealed.current.add(target);
        if (!preference.matches) target.dataset.sectionEntering = "";
      }
    });

    for (const section of sections) {
      // Keep the initial viewport readable if hydration follows the first paint.
      const { top, bottom } = section.getBoundingClientRect();
      if (preference.matches || (top < window.innerHeight && bottom > 0)) {
        revealed.current.add(section);
      } else if (!revealed.current.has(section)) {
        observer.observe(section);
      }
    }

    function finish(section: HTMLElement) {
      observer.unobserve(section);
      revealed.current.add(section);
      delete section.dataset.sectionEntering;
    }

    function onFocus(event: FocusEvent) {
      const section = event.target instanceof Element
        ? event.target.closest<HTMLElement>(sectionSelector)
        : null;
      if (section) finish(section);
    }

    function onAnimationEnd(event: AnimationEvent) {
      const section = event.target;
      if (section instanceof HTMLElement && section.matches(sectionSelector)) finish(section);
    }

    function onPreferenceChange() {
      if (preference.matches) sections.forEach(finish);
    }

    root.addEventListener("focusin", onFocus);
    root.addEventListener("animationend", onAnimationEnd);
    preference.addEventListener?.("change", onPreferenceChange);
    return () => {
      observer.disconnect();
      root.removeEventListener("focusin", onFocus);
      root.removeEventListener("animationend", onAnimationEnd);
      preference.removeEventListener?.("change", onPreferenceChange);
      sections.forEach((section) => delete section.dataset.sectionEntering);
    };
  }, []);

  return <div ref={scope} className={styles.scope}>{children}</div>;
}
