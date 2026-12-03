"use client";

import { useEffect, useState } from "react";
import type { PlanConfig } from "@/components/pricing/plan-types";
import { englishPlanCard } from "@/lib/i18n/plan-en";
import s from "./english-plans.module.css";

export default function EnglishPlans({ pricingPage = false }: { pricingPage?: boolean } = {}) {
  const [plans, setPlans] = useState<PlanConfig[] | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/subscription/plans", { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("Unable to load plans");
        const data = await response.json();
        if (!Array.isArray(data.plans)) throw new Error("Invalid plan data");
        setPlans(data.plans);
      })
      .catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, []);

  if (error) return <p role="alert">Plans could not be loaded. <a href="/pricing">View Arabic pricing.</a></p>;
  if (plans === null) return <p role="status">Loading plans…</p>;
  if (!plans.length) return <p>No plans are available right now.</p>;

  return (
    <div className={s.grid} data-tier-count={plans.length}>
      {plans.map((plan) => {
        const card = englishPlanCard(plan);
        const anchor = `plan-${plan.plan.toLowerCase()}`;
        return (
          <article id={pricingPage ? anchor : undefined} className={s.card} key={plan.plan}>
            <div className={s.header}>
              {card.isNameTranslated && <bdi className={s.arabic} lang="ar">{card.arabicName}</bdi>}
              {card.badge && <span className={s.badge}>{card.badge}</span>}
            </div>
            <h3 lang={card.isNameTranslated ? "en" : "ar"}>{card.name}</h3>
            {card.tagline && <p className={s.tagline}>{card.tagline}</p>}
            <div className={s.prices}>
              <p className={s.monthly}>{card.monthly}</p>
              {card.annual && <p className={s.annual}>{card.annual}</p>}
            </div>
            <ul className={s.features}>
              {card.features.map((feature) => <li key={feature}>{feature}</li>)}
            </ul>
            <a className={s.cta} href={pricingPage ? "/pricing" : `/en/pricing#${anchor}`}
              aria-label={pricingPage ? `View ${card.name} in Arabic` : `See full details for ${card.name}`}>
              {pricingPage ? "View in Arabic" : "Full plan details"}
            </a>
          </article>
        );
      })}
    </div>
  );
}
