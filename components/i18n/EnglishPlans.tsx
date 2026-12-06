"use client";

import { useCurrentUser } from "@/app/providers";
import { sellerBillingPath, sellerPlanHref, sellerRegisterHref } from "@/lib/i18n/english-seller-start";
import { ArrowRight } from "lucide-react";
import type { PlanConfig } from "@/components/pricing/plan-types";
import { imageGenerationEnabled } from "@/lib/munira/image-policy";
import { englishPlanCard } from "@/lib/i18n/plan-en";
import s from "./english-plans.module.css";

export default function EnglishPlans({ plans, pricingPage = false }: { plans: PlanConfig[] | null; pricingPage?: boolean }) {
  const { user } = useCurrentUser();
  if (!plans?.length) return <p role="status">{plans ? "No plans are available right now." : "Plans could not be loaded."}</p>;

  return (
    <div className={s.grid} data-tier-count={plans.length}>
      {plans.map(plan => {
        const card = englishPlanCard(plan);
        const anchor = `plan-${plan.plan.toLowerCase()}`;
        return (
          <article id={pricingPage ? anchor : undefined} className={s.card} key={plan.plan} data-popular={card.badge ? "true" : undefined}>
            <div className={s.header}>
              {card.badge && <span className={s.badge}>{card.badge}</span>}
            </div>
            <h3>{card.name}</h3>
            {card.tagline && <p className={s.tagline}>{card.tagline}</p>}
            <div className={s.prices}>
              <p className={s.monthly}>{card.monthly}</p>
              {card.annual && <p className={s.annual}>{card.annual}</p>}
            </div>
            <ul className={s.features} role="list">
              {card.features.filter((_, index) => pricingPage || index < 2 || (index === 2 && imageGenerationEnabled()) || index === 3 || index === 4).map(feature => (
                <li key={feature} data-availability={/(not included|^No product listings)$/.test(feature) ? "limited" : feature.endsWith("(coming soon)") ? "upcoming" : undefined}>
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
            <a className={s.cta} href={pricingPage ? (user ? sellerPlanHref(sellerBillingPath, plan.plan) : sellerRegisterHref(plan.plan)) : `/en/pricing#${anchor}`}
              aria-label={pricingPage ? `Choose ${card.name}` : `See full details for ${card.name}`}>
              {pricingPage ? `Choose ${card.name}` : "Full plan details"} <ArrowRight size={16} aria-hidden="true" />
            </a>
          </article>
        );
      })}
    </div>
  );
}
