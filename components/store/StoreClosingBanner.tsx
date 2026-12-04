// components/store/StoreClosingBanner.tsx
import { t } from "@/theme";
import { uiVars } from "@/components/ui/vars";
import type { StoreDetail } from "./types";
import s from "./sections.module.css";

export default function StoreClosingBanner({ store: _store, english = false }: { store: StoreDetail; english?: boolean }) {
  return (
    <section
      aria-label={english ? "Support this stall" : "رسالة ختامية للمتجر"}
      className={s.section}
      style={{ ...uiVars, maxWidth: t.layout.containerMaxWidth, paddingBottom: 56 }}
    >
      <div className={s.closing}>
        <div>
          <h2 className={s.closingTitle} style={{ fontFamily: t.typography.fontFamily.display }}>
            {english ? "Thank you for visiting this stall" : "شكرًا لمرورك على بسطتنا"}
          </h2>
          <p className={s.closingText}>{english ? "Every order supports the work of a Saudi family." : "كل طلب من بسطات الأسر السعودية يدعم عمل أهلها."}</p>
        </div>
        <a href="#products" className={s.closingCta}>
          {english ? "Back to stall products" : "العودة إلى منتجات البسطة"}
        </a>
      </div>
    </section>
  );
}
