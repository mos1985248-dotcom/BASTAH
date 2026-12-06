"use client";

import { ArrowUp } from "lucide-react";
import s from "./footer.module.css";

export default function BackToTop() {
  const scrollToTop = () => {
    document.getElementById("site-top")?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  };

  return (
    <button type="button" data-munira-clear="" className={s.backToTop} onClick={scrollToTop} aria-label="الصعود إلى أعلى الصفحة" title="الصعود إلى أعلى الصفحة">
      <ArrowUp size={21} aria-hidden="true" />
    </button>
  );
}
