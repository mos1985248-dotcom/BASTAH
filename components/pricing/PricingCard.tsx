
// components/pricing/PricingCard.tsx
"use client";

import { useState } from "react";
import { Check, MessageCircle, Image as ImageIcon } from "lucide-react";
import { formatNumber } from "@/lib/format-number";
import { uiVars } from "@/components/ui/vars";
import styles from "./PricingCard.module.css";
import { formatPlatformCopy } from "@/lib/brand";
import { muniraMessageLabel, muniraImageLabel, publicPlanNameAr, publicPlanFeatureAr, publicPlanBadgeAr, publicPlanTaglineAr, type PlanConfig } from "./plan-types";
import { useCurrentUser } from "@/app/providers";

function cardText(text: string) {
  return formatPlatformCopy(text)
    .replace(/(^|[^\p{L}\p{N}_])بسطة مارت\s+(?=(?:بداية|نمو|انطلاق|انطلاقة|إطلاق|ازدهار|أزهار)(?![\p{L}\p{N}_]))/gu, "$1")
    .replace(/[⭐🌟✨★☆✦✧]\uFE0F?/gu, "").trim();
}

export default function PricingCard({
  plan,
  billing,
}: {
  plan: PlanConfig;
  billing: "monthly" | "yearly";
}) {
  const { user } = useCurrentUser();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const displayPrice =
    billing === "yearly"
      ? Math.round(plan.priceYearly / 12)
      : plan.priceMonthly;

  const badge = cardText(publicPlanBadgeAr(plan));
  const tagline = publicPlanTaglineAr(plan);
  const hasOwnStore = Boolean(user?.store);

  const handleUpgrade = async () => {
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/subscription/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          plan: plan.plan,
          billingCycle: billing,
        }),
      });

      const body = await res.json();

      if (!res.ok) {
        throw new Error(
          body?.error ?? "تعذّر تنفيذ العملية"
        );
      }

      if (body.requiresPayment) {
        window.location.href = body.paymentUrl;
      } else {
        window.location.href =
          "/dashboard?planChanged=1";
      }
    } catch (err: any) {
      setError(
        err.message ?? "تعذّر تنفيذ العملية"
      );
      setLoading(false);
    }
  };

  const actionClass = `${styles.action} basita-btn-interactive`;

  return (
    <article dir="rtl" className={styles.card} data-highlighted={Boolean(badge)} style={uiVars}>
      <header className={styles.header}>
        <div className={styles.badgeSlot}>{badge && <span className={styles.badge}>{badge}</span>}</div>
        <h3>{publicPlanNameAr(plan)}</h3>
        {tagline && <p>{cardText(tagline)}</p>}
      </header>

      <div className={styles.price}>
        <div><strong>{displayPrice === 0 ? "مجانًا" : formatNumber(displayPrice, "ar")}</strong>{displayPrice > 0 && <span>ر.س / شهريًا</span>}</div>
        {billing === "yearly" && displayPrice > 0 && <p>عند الدفع السنوي</p>}
      </div>

      {hasOwnStore ? (
        <button type="button" onClick={handleUpgrade} disabled={loading} className={actionClass}>
          {loading ? "جاري التحويل..." : "اختيار هذه الباقة"}
        </button>
      ) : (
        <a href={user ? "/dashboard/create-store" : "/register"} className={actionClass}>
          {user ? "فتح بسطة" : plan.priceMonthly === 0 ? "بداية مجانية" : "اختيار الباقة"}
        </a>
      )}

      {error && <p className={styles.error} role="alert">{error}</p>}

      <ul className={styles.features}>
        <li className={styles.muniraFeature}><MessageCircle size={16} strokeWidth={1.7} aria-hidden="true" /><span>منيرة: {muniraMessageLabel(plan)}</span></li>
        <li className={styles.muniraFeature}><ImageIcon size={16} strokeWidth={1.7} aria-hidden="true" /><span>{muniraImageLabel(plan)}</span></li>
        {plan.featuresAr.filter(feature => !feature.includes("منيرة")).map(feature => <li key={feature}><Check size={15} strokeWidth={1.8} aria-hidden="true" /><span>{publicPlanFeatureAr(cardText(feature))}</span></li>)}
      </ul>
    </article>
  );
}
