// components/home/StoryBlogCTARow.tsx
// روابط "قصتنا" و"المدونة" تشير لصفحات خارطة الطريق الحالية.
import { ArrowLeft, BookOpen, Heart, type LucideIcon } from "lucide-react";
import { t } from "@/theme";
import { uiVars } from "@/components/ui/vars";
import s from "./story.module.css";

const LINKS: {
  href: string;
  Icon: LucideIcon;
  title: string;
  text: string;
  cta: string;
}[] = [
  {
    href: "/story",
    Icon: Heart,
    title: "قصتنا",
    text: "من فكرة بسيطة إلى منصة تدعم الأسر السعودية المنتجة وتصنع أثرًا حقيقيًا.",
    cta: "اقرأ قصتنا",
  },
  {
    href: "/blog",
    Icon: BookOpen,
    title: "المدونة",
    text: "تعرّف على قصص ملهمة ونصائح لرواد الأعمال وأخبار الأسر المنتجة.",
    cta: "تصفّح المدونة",
  },
];

export default function StoryBlogCTARow({ startStoreHref }: { startStoreHref?: "/register" | "/dashboard/create-store" }) {
  const display = t.typography.fontFamily.display;
  return (
    <section
      aria-label="قصتنا والمدونة وابدأ متجرك"
      className={s.section}
      style={{ ...uiVars, maxWidth: t.layout.containerMaxWidth }}
    >
      <div className={`${s.grid} ${startStoreHref ? s.three : ""}`}>
        {LINKS.map(({ href, Icon, title, text, cta }) => (
          <a key={href} href={href} className={s.card}>
            <Icon size={28} strokeWidth={1.5} className={s.icon} aria-hidden="true" />
            <h3 className={s.title} style={{ fontFamily: display }}>{title}</h3>
            <p className={s.text}>{text}</p>
            <span className={s.link}>
              {cta}
              <ArrowLeft size={16} strokeWidth={2} aria-hidden="true" />
            </span>
          </a>
        ))}

        {startStoreHref && (
          <a href={startStoreHref} className={`${s.card} ${s.start}`}>
            <p className={s.kicker}>الباقة المجانية</p>
            <h3 className={`${s.title} ${s.startTitle}`} style={{ fontFamily: display }}>
              <span className={s.desktopCopy}>ابدأ متجرك مجانًا</span>
              <span className={s.mobileCopy}>ابدأ بسطتك مجانًا</span>
            </h3>
            <p className={s.text}>
              <span className={s.desktopCopy}>{startStoreHref === "/register"
                ? "سجّل حساب تاجر مجانًا، ثم أنشئ متجرك على بسطة مارت."
                : "أنشئ متجرك المجاني باستخدام حسابك الحالي على بسطة مارت."}</span>
              <span className={s.mobileCopy}>{startStoreHref === "/register"
                ? "سجّل حساب تاجر مجانًا، ثم أنشئ بسطتك على بسطة مارت."
                : "أنشئ بسطتك المجانية باستخدام حسابك الحالي على بسطة مارت."}</span>
            </p>
            <span className={s.startCta}>
              <span className={s.desktopCopy}>{startStoreHref === "/register" ? "سجّل كتاجر مجانًا" : "أنشئ متجرك مجانًا"}</span>
              <span className={s.mobileCopy}>{startStoreHref === "/register" ? "سجّل كتاجر مجانًا" : "أنشئ بسطتك مجانًا"}</span>
            </span>
          </a>
        )}
      </div>
    </section>
  );
}
