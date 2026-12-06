"use client";

// components/home/MuniraShowcase.tsx
import {
  BarChart3,
  ImageIcon,
  PenLine,
  Tag,
  type LucideIcon,
} from "lucide-react";
import Image from "next/image";
import { t } from "@/theme";
import { uiVars } from "@/components/ui/vars";
import { imageGenerationEnabled } from "@/lib/munira/image-policy";
import MuniraChat from "./MuniraChat";
import MerchantToolCopy from "./MerchantToolCopy";
import tools from "./merchant-tools.module.css";
import s from "./munira.module.css";

const CAPABILITIES: { Icon: LucideIcon; label: string; mobile: string }[] = [
  { Icon: BarChart3, label: "تحليل الأداء والمبيعات", mobile: "كيف ماشية مبيعاتك؟" },
  { Icon: ImageIcon,
    label: imageGenerationEnabled() ? "توليد صور المنتجات" : "توليد صور المنتجات، قريبًا",
    mobile: imageGenerationEnabled() ? "توليد صور المنتجات" : "توليد الصور، قريبًا",
  },
  { Icon: PenLine, label: "كتابة وصف المنتجات", mobile: "وصف يساعد على عرض المنتج" },
  { Icon: Tag, label: "كتابة أسماء المنتجات", mobile: "أسماء مقترحة للمنتجات" },
];

export default function MuniraShowcase() {
  return (
    <section
      aria-labelledby="munira-heading"
      className={`${s.section} ${tools.section}`}
      style={{ ...uiVars, maxWidth: t.layout.containerMaxWidth }}
    >
      <div className={`${s.card} ${s.showcase}`}>
        <div className={s.copy}>
          <div className={s.intro} data-home-reveal>
            <div className={s.portraitHeading}>
              <span className={s.showcasePortrait}>
                <Image src="/images/munira-avatar.png" alt="صورة منيرة" width={128} height={128} sizes="(max-width: 767px) 70px, 84px" />
              </span>
              <div>
                <p className={s.kicker}>رفيقة بسطتك</p>
                <h2 id="munira-heading" className={s.title} style={{ fontFamily: t.typography.fontFamily.display }}>
                  منيرة
                </h2>
              </div>
            </div>
            <p className={s.lead}><MerchantToolCopy desktop="مساعدتك الذكية في إدارة بسطتك ومتابعة مبيعاتك" mobile="مساعدة في كتابة أوصاف المنتجات واقتراح أسمائها ومتابعة المبيعات." /></p>
          </div>

          <ul className={s.chips} data-home-reveal-group>
            {CAPABILITIES.map(({ Icon, label, mobile }) => (
              <li key={label} className={s.chip} data-home-reveal>
                <Icon size={20} strokeWidth={1.8} aria-hidden="true" />
                <MerchantToolCopy desktop={label} mobile={mobile} />
              </li>
            ))}
          </ul>

          <button type="button" className={s.cta} onClick={() => document.getElementById("public-munira-launch")?.click()}>
            المساعدة مع منيرة
          </button>
        </div>

        <MuniraChat />
      </div>
    </section>
  );
}
