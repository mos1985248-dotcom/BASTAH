import { ArrowLeft, Calculator, PackagePlus } from "lucide-react";
import { t } from "@/theme";
import { uiVars } from "@/components/ui/vars";
import frame from "./munira.module.css";
import MerchantToolCopy from "./MerchantToolCopy";
import tools from "./merchant-tools.module.css";
import s from "./product-tools.module.css";
import daftari from "./daftari.module.css";

export default function ProductToolsShowcase() {
  return (
    <section
      className={`${frame.section} ${tools.section}`}
      style={{ ...uiVars, maxWidth: t.layout.containerMaxWidth }}
      aria-labelledby="product-tools-heading"
    >
      <div className={`${frame.card} ${s.card}`}>
        <header className={s.header}>
          <div className={s.heading}>
          <p className={s.kicker}>أدوات إدارة البسطة</p>
          <h2 id="product-tools-heading" className={daftari.title} style={{ fontFamily: t.typography.fontFamily.display }}>
            التسعير والمخزون
          </h2>
          <p className={s.subtitle}>سعر محسوب ومخزون منظّم، من صفحة منتجاتك.</p>
          </div>
          <a href="/dashboard/products" className={`${frame.cta} ${s.cta}`}>
            اذهب إلى منتجاتك
            <ArrowLeft size={17} aria-hidden="true" />
          </a>
        </header>

        <ul className={s.features}>
          <li className={s.feature}>
            <Calculator className={s.icon} size={22} strokeWidth={1.8} aria-hidden="true" />
            <div>
              <h3><MerchantToolCopy desktop="محرك التسعير" mobile="سعّر على بيّنة" /></h3>
              <p><MerchantToolCopy desktop="أدخل تكلفة المنتج، وقارن بين ثلاثة أسعار مقترحة حسب هامش الربح." mobile="احسب تكلفتك واختر سعرك." /></p>
              <p className={s.detailLabel}>ثلاثة خيارات لسعرك</p>
              <ul className={s.tiers} aria-label="خيارات التسعير">
                <li><MerchantToolCopy desktop="اقتصادي" mobile="سعر خفيف" /></li>
                <li><MerchantToolCopy desktop="متوازن" mobile="سعر وسط" /></li>
                <li><MerchantToolCopy desktop="مميز" mobile="سعر أعلى" /></li>
              </ul>
            </div>
          </li>
          <li className={s.feature}>
            <PackagePlus className={s.icon} size={22} strokeWidth={1.8} aria-hidden="true" />
            <div>
              <h3><MerchantToolCopy desktop="تسجيل المخزون" mobile="جهّز كميّتك بدري" /></h3>
              <p><MerchantToolCopy desktop="عند وصول بضاعة، سجّل الكمية وسعر الشراء من صفحة المنتج. يُسجَّل التاريخ تلقائيًا." mobile="سجّل كميّتك وتكلفتها أول بأول." /></p>
              <p className={s.detailLabel}>بيانات تسجيل المخزون</p>
              <ul className={s.stockSteps} aria-label="بيانات المخزون"><li>الكمية</li><li>سعر الشراء</li><li>التاريخ تلقائيًا</li></ul>
            </div>
          </li>
        </ul>
      </div>
    </section>
  );
}
