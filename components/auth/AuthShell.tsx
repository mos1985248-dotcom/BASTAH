// components/auth/AuthShell.tsx
// Shared authentication layout: branded desktop panel and compact mobile header.

import Image from "next/image";
import { uiVars } from "@/components/ui/vars";
import s from "./auth.module.css";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import AuthHeritageVideo from "./AuthHeritageVideo";

const SCENES = {
  heritage: {
    kicker: "من قلب السوق السعودي",
    headline: "أهلاً بعودتك إلى بسطة مارت",
    lead: "سوق الأسر المنتجة السعودية: منتجات أصيلة بأيدي أصحابها، وتجربة تسوق سهلة.",
  },
  souq: {
    kicker: "انضم إلى بسطة مارت",
    headline: "ابدأ رحلتك في سوق الأسر المنتجة",
    lead: "افتح متجرك أو تسوّق من بيوت منتجة سعودية، واحجز لك مكاناً في السوق.",
  },
  home: {
    kicker: "حسابك في أمان",
    headline: "نعيدك إلى حسابك بسهولة",
    lead: "خطوات قصيرة وواضحة، وتعود لمتجرك أو لتسوقك كما تركتها.",
  },
} as const;

export default function AuthShell({
  title,
  subtitle,
  scene = "heritage",
  children,
  compact = false,
}: {
  title?: string;
  subtitle?: string;
  scene?: keyof typeof SCENES;
  children: React.ReactNode;
  compact?: boolean;
}) {
  const view = SCENES[scene];

  return (
    <div className={`${s.root}${compact ? ` ${s.compactRegister}` : ""}`} style={uiVars}>
      <main className={s.main}>
        <div className={s.panel}>
          <div className={s.card}>
            {title && <h1 className={s.title}>{title}</h1>}
            {subtitle && <p className={s.sub}>{subtitle}</p>}
            {children}
          </div>
        </div>
      </main>

      <aside className={s.aside} aria-label="عن بسطة مارت">
        <div className={s.brandRow}>
          <Link href="/" className={s.homeArrow} aria-label="العودة إلى بسطة مارت"><ArrowRight size={22} strokeWidth={1.8} aria-hidden="true" /></Link>
          <div className={s.brand}>
            <span className={s.logoBox}>
              <Image src="/images/logo-icon.png" alt="" width={36} height={36} />
            </span>
            <span>
              <span className={s.brandName}>بسطة مارت</span>
              <span className={s.brandTag}>منصة الأسر المنتجة السعودية</span>
            </span>
          </div>
        </div>
        <AuthHeritageVideo />
        <div className={s.asideBottom}>
          <span className={s.kicker}>{view.kicker}</span>
          <h2 className={s.headline}>{view.headline}</h2>
          <p className={s.lead}>{view.lead}</p>
        </div>
      </aside>
    </div>
  );
}
