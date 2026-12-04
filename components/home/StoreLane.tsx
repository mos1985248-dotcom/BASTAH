"use client";
// components/home/StoreLane.tsx
// ممشى السوق: شريط أفقي يُتصفَّح بالسحب على الجوال وبالسهمين على الشاشات الكبيرة.
import { useRef, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import s from "./stalls.module.css";
import DesktopHeritageGate from "@/components/marketplace/DesktopHeritageGate";
import MobileHeritageGate from "@/components/marketplace/MobileHeritageGate";

export default function StoreLane({ children, locale = "ar" }: { children: ReactNode; locale?: "ar" | "en" }) {
  const ref = useRef<HTMLDivElement>(null);
  const english = locale === "en";
  const welcome = english ? "Welcome to our souk" : undefined;

  // الاتجاه RTL: التقدّم للأمام = تمرير بقيمة سالبة
  const go = (dir: 1 | -1) => {
    const el = ref.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: (english ? dir : -dir) * el.clientWidth * 0.8, behavior: reduce ? "auto" : "smooth" });
  };

  return (
    <div className={s.laneWrap} dir={english ? "ltr" : "rtl"}>
      <DesktopHeritageGate welcome={welcome} />
      <div className={s.mobileGateWrap}><MobileHeritageGate welcome={welcome} /></div>
      <div ref={ref} className={s.lane} tabIndex={0} role="group" aria-label={english ? "Souk walkway" : "بسطات السوق"} data-home-reveal-group>
        {children}
      </div>
      <div className={s.arrows}>
        <button type="button" className={s.arrow} onClick={() => go(-1)} aria-label={english ? "Previous stalls" : "البسطات السابقة"}>
          {english ? <ChevronLeft size={20} strokeWidth={2} /> : <ChevronRight size={20} strokeWidth={2} />}
        </button>
        <button type="button" className={s.arrow} onClick={() => go(1)} aria-label={english ? "Next stalls" : "البسطات التالية"}>
          {english ? <ChevronRight size={20} strokeWidth={2} /> : <ChevronLeft size={20} strokeWidth={2} />}
        </button>
      </div>
    </div>
  );
}
