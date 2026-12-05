
// components/about/AboutGlobalReach.tsx

import Image from "next/image";
import { t } from "@/theme";
import styles from "./AboutGlobalReach.module.css";

export default function AboutGlobalReach() {
  return (
    <section
      style={{
        background: t.colors.cream.bg,
        padding: `${t.spacing["16"]} ${t.spacing["5"]}`,
        direction: "rtl",
      }}
    >
      <div className={styles.container}>
        <div className={styles.layout}>
          <div className={styles.image}>
            <Image
              src="/images/story/story-global-reach.jpg.jpg"
              alt="منتجات محلية تحمل الهوية السعودية"
              fill
              sizes="(max-width: 900px) 100vw, 48vw"
              style={{
                objectFit: "cover",
              }}
            />
          </div>

          <div className={styles.content}>
            <p className={styles.eyebrow}>الوصول</p>

            <h2
              style={{
                margin: 0,
                color: t.colors.primary[900],
                fontSize: t.typography.fontSize["3xl"],
                fontWeight: t.typography.fontWeight.bold,
                lineHeight: 1.5,
              }}
            >
              من الأسرة إلى عملاء داخل السعودية
            </h2>

            <div className={styles.text}>
              <p>
                بدأت الفكرة من الأسرة والمنتج الشعبي، ليكون اكتشاف المنتجات المحلية أسهل.
              </p>

              <p>
                تجمع البسطات وصفات البيوت وعمل الحرفيين.
              </p>

              <p>
                يحمل كل منتج شيئًا من ذاكرة مكانه.
              </p>

              <p>
                يتيح السوق التعرّف على المنتجات وصُنّاعها.
              </p>

              <p className={styles.highlight}>
                تختلف خيارات التوصيل داخل السعودية حسب البسطة والمدينة والتغطية.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}