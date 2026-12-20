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
    text: "من فكرة بسيطة إلى منصة تدعم الأسر السعودية المنتجة.",
    cta: "قراءة قصتنا",
  },
  {
    href: "/blog",
    Icon: BookOpen,
    title: "المدونة",
    text: "نصائح لأصحاب البسطات وأخبار المنصة",
    cta: "استعراض المدونة",
  },
];

export default function StoryBlogCTARow({ startStoreHref }: { startStoreHref?: "/register" | "/dashboard/create-store" }) {
  const display = t.typography.fontFamily.display;
  return (
    <section
      data-section-reveal=""
      aria-label="قصتنا والمدونة وفتح بسطة"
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
              فتح بسطة مجانًا
            </h3>
            <p className={s.text}>
              {startStoreHref === "/register"
                ? "تسجيل حساب تاجر مجانًا ثم فتح بسطة على بسطة مارت."
                : "فتح بسطة مجانية بالحساب الحالي على بسطة مارت."}
            </p>
            <span className={s.startCta}>
              {startStoreHref === "/register" ? "التسجيل كتاجر مجانًا" : "فتح بسطة مجانًا"}
            </span>
          </a>
        )}
      </div>
    </section>
  );
}
