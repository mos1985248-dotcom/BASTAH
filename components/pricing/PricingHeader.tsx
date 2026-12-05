
import { Store, ChevronDown } from "lucide-react";
import { uiVars } from "@/components/ui/vars";
import styles from "./PricingHeader.module.css";

export default function PricingHeader({
  billing,
  onBillingChange,
}: {
  billing: "monthly" | "yearly";
  onBillingChange: (v: "monthly" | "yearly") => void;
}) {
  return (
    <section
      className={styles.header}
      dir="rtl"
      style={uiVars}
    >
      <div className={styles.inner}>
        <div
          aria-hidden="true"
          className={styles.mark}
        >
          <Store size={22} strokeWidth={1.6} />
        </div>

        <h1 className={styles.title}>
          اختر الباقة التي تناسب بسطتك
        </h1>

        <p className={styles.description}>
          ابدأ مجانًا وطوّر بسطتك مع نمو أعمالك، دون عمولة على المبيعات.
        </p>

        <div
          className={styles.billingSwitch}
          role="group"
          aria-label="دورة الفوترة"
        >
          {(["monthly", "yearly"] as const).map((opt) => {
            const active = billing === opt;

            return (
              <button
                key={opt}
                type="button"
                onClick={() => onBillingChange(opt)}
                aria-pressed={active}
                className={`${styles.billingButton} ${
                  active ? styles.billingButtonActive : ""
                }`}
              >
                {opt === "monthly"
                  ? "شهري"
                  : "سنوي (توفير ٢٠٪)"}
              </button>
            );
          })}
        </div>
        <a href="#compare" className={styles.compareLink}>
          قارن الباقات <ChevronDown size={15} strokeWidth={1.7} aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}
