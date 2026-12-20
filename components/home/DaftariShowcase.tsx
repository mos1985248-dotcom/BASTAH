// components/home/DaftariShowcase.tsx
import { ArrowLeft, ClipboardList, Receipt, TrendingUp, Wallet, type LucideIcon } from "lucide-react";
import { t } from "@/theme";
import { uiVars } from "@/components/ui/vars";
import MerchantToolCopy from "./MerchantToolCopy";
import tools from "./merchant-tools.module.css";
import s from "./daftari.module.css";

const ENTRIES: { Icon: LucideIcon; label: string; mobile: string }[] = [
  { Icon: Wallet, label: "تسجيل المدفوعات", mobile: "وش دخل من المبيعات؟" },
  { Icon: Receipt, label: "تسجيل المصروفات", mobile: "وش راح على الخامات والتغليف؟" },
  { Icon: TrendingUp, label: "حساب الأرباح", mobile: "كم بقي لك ربح صافي؟" },
  { Icon: ClipboardList, label: "تقارير سهلة وواضحة", mobile: "ملخّص بسطتك بنظرة" },
];

export default function DaftariShowcase() {
  return (
    <section
      data-section-reveal=""
      aria-labelledby="daftari-heading"
      className={`${s.section} ${tools.section}`}
      style={{ ...uiVars, maxWidth: t.layout.containerMaxWidth }}
    >
      <div className={s.grid}>
        <div className={s.copy}>
          <div className={s.heading}>
            <p className={s.kicker}>أرقامك بين يديك</p>
            <h2 id="daftari-heading" className={s.title} style={{ fontFamily: t.typography.fontFamily.display }}>
              دفاتري
            </h2>
            <p className={s.sub}>دفتر المبيعات والمصاريف</p>
          </div>
          <p className={s.lead}>
            <MerchantToolCopy
              desktop="مثل دفتر البسطة: المبيعات والمصاريف وصافي الربح في مكان واحد."
              mobile="متابعة المبيعات والمصاريف والأرباح."
            />
          </p>
        </div>

        {/* صفحة دفتر: المزايا نفسها هي أسطر الدفتر، بلا أرقام مختلقة */}
        <div className={s.ledger}>
          <div className={s.binding} aria-hidden="true" />
          <p className={s.ledgerTitle} style={{ fontFamily: t.typography.fontFamily.display }} aria-hidden="true">
            دفتر البسطة
          </p>
          <p className={s.ledgerHint}>المبيعات والمصروفات والأرباح في مكان واحد</p>
          <div className={s.entries} role="list" aria-label="ما يتيحه دفاتري">
            {ENTRIES.map(({ Icon, label, mobile }) => (
              <div key={label} role="listitem" className={s.entry}>
                <Icon size={20} strokeWidth={1.7} aria-hidden="true" />
                <span className={s.entryLabel}><MerchantToolCopy desktop={label} mobile={mobile} /></span>
                <span className={s.leader} aria-hidden="true" />
            </div>
          ))}
          </div>
        </div>
      </div>

      <div className={s.band}>
        <div>
          <h3 className={s.bandTitle} style={{ fontFamily: t.typography.fontFamily.display }}>
            بدون عمولات
          </h3>
          <p className={s.bandText}>
            ما نأخذ عمولة على مبيعاتك. رسوم الاشتراك حسب باقتك.
          </p>
        </div>
        <a href="/pricing" className={s.bandCta}>
          التعرّف على الباقات
          <ArrowLeft size={16} strokeWidth={2} aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}
