"use client";

import { useEffect, useRef, useState } from "react";
import type { PlanConfig } from "@/components/pricing/plan-types";
import { englishPlanCard } from "@/lib/i18n/plan-en";
import type { SellerPlan } from "@/lib/i18n/english-seller-start";
import s from "@/app/en/seller/seller.module.css";
import b from "./seller-billing.module.css";
import {
  billingDate, billingMoney, billingPeriod, changeKind, cycleLabel, isPlanKey, invoiceReference,
  paymentPage, paymentStatusHref, planLabel, receiptHref, statusLabel,
  type BillingCycle, type BillingData,
} from "./billing";
import useSubscription from "./useSubscription";

type Choice = { plan: PlanConfig["plan"]; cycle: BillingCycle };
const actionLabels = {
  upgrade: "Upgrade plan", downgrade: "Downgrade plan", renew: "Renew plan",
  cycle: "Change billing cycle", current: "Current plan",
} as const;

function errorMessage(status?: number) {
  if (status === 401 || status === 403) return "This action isn’t available for your current session. Sign in again or contact support.";
  if (status === 404) return "We couldn’t find a subscription for this stall.";
  if (status === 409) return "Your plan or a recent invoice may have changed. Check your invoice history before trying again.";
  if (status === 422) return "This plan is no longer available. Refresh the page to check your options.";
  if (status === 502 || status === 503) return "The payment service is unavailable. Check your invoice history before you retry.";
  return "We couldn’t complete this request. Check your invoice history before you retry.";
}

function ChangePlan({ current, requestedPlan, onChanged }: { current: BillingData["subscription"]; requestedPlan: SellerPlan | null; onChanged: () => void }) {
  const [plans, setPlans] = useState<PlanConfig[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [selection, setSelection] = useState<Choice>({ plan: requestedPlan ?? current.plan, cycle: requestedPlan && requestedPlan !== current.plan ? "monthly" : current.billingCycle });
  const [review, setReview] = useState<Choice | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    fetch("/api/subscription/plans", { signal: controller.signal, cache: "no-store" })
      .then(async response => {
        if (!response.ok) throw new Error();
        const data = await response.json();
        if (!Array.isArray(data?.plans)) throw new Error();
        if (active) setPlans(data.plans.filter((plan: PlanConfig) => plan && isPlanKey(plan.plan)));
      })
      .catch(() => { if (active) setLoadError(true); });
    return () => { active = false; controller.abort(); };
  }, [loadAttempt]);

  const requestedUnavailable = !!(requestedPlan && plans && !plans.some(plan => plan.plan === requestedPlan));
  const selected = plans?.find(plan => plan.plan === selection.plan) ?? plans?.find(plan => plan.plan === current.plan) ?? plans?.[0];
  const annualAvailable = Boolean(selected && selected.priceYearly > 0);
  const cycle = annualAvailable ? (selected?.plan === current.plan && selected.plan !== selection.plan ? current.billingCycle : selection.cycle) : "monthly";
  const kind = selected ? changeKind(current, selected.plan, cycle) : "current";
  const amount = selected ? (cycle === "yearly" ? selected.priceYearly : selected.priceMonthly) : 0;

  const canReview = kind !== "current" && (kind === "downgrade" || (Number.isFinite(amount) && amount > 0));

  async function submit() {
    if (!review || !selected || !canReview || review.plan !== selected.plan || review.cycle !== cycle || submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/subscription/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: review.plan, billingCycle: review.cycle, locale: "en" }),
      });
      if (!response.ok) { setError(errorMessage(response.status)); return; }
      const result = await response.json();
      if (result.requiresPayment === true) {
        const url = paymentPage(result.paymentUrl);
        if (!url) { setError("We couldn’t verify the payment link. Check your invoice history for this request."); return; }
        window.location.assign(url);
      } else if (result.requiresPayment === false && kind === "downgrade") {
        onChanged();
      } else {
        setError(errorMessage());
      }
    } catch {
      setError(errorMessage());
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  return (
    <section className={s.panel} aria-labelledby="plan-options-title">
      <h2 id="plan-options-title" className={b.detailTitle}>Manage your plan</h2>
      <p className={s.intro}>Review prices and billing before making a change. <a className={b.link} href="/en/pricing">Compare plan features</a></p>
      {loadError ? (
        <div><p role="alert">We couldn’t load the available plans.</p><button className={s.secondary} onClick={() => { setLoadError(false); setLoadAttempt(attempt => attempt + 1); }}>Reload plans</button></div>
      ) : !plans ? <p role="status">Loading available plans…</p> : !selected ? <p>No plans available right now.</p> : (
        <form className={`${s.form} ${b.options}`} onSubmit={event => {
          event.preventDefault();
          if (canReview && !busy) { setError(""); setReview({ plan: selected.plan, cycle }); }
        }}>
          {requestedUnavailable && <p role="status">The plan you selected is no longer offered. No change has been made.</p>}
          <label htmlFor="seller-plan">Seller plan</label>
          <select id="seller-plan" value={selected.plan} disabled={busy} onChange={event => {
            if (isPlanKey(event.target.value)) { setSelection({ plan: event.target.value, cycle }); setReview(null); setError(""); }
          }}>
            {plans.map(plan => <option key={plan.plan} value={plan.plan}>{englishPlanCard(plan).name}</option>)}
          </select>
          <label htmlFor="seller-cycle">Billing cycle</label>
          <select id="seller-cycle" value={cycle} disabled={busy || !annualAvailable} onChange={event => {
            setSelection({ plan: selected.plan, cycle: event.target.value === "yearly" ? "yearly" : "monthly" });
            setReview(null); setError("");
          }}>
            <option value="monthly">Monthly</option>
            {annualAvailable && <option value="yearly">Annual</option>}
          </select>
          <p>{amount === 0 ? "Free" : `${billingMoney(amount)} billed ${cycle}`}</p>
          {!canReview && kind !== "current" && <p>This plan can’t be renewed online. Contact support if you need help.</p>}
          <div className={s.actions}>
            <button className={s.primary} disabled={!canReview || busy || Boolean(review)} type="submit">
              {kind === "current" ? "Current plan" : "Review change"}
            </button>
          </div>
          {review && (
            <div className={b.review} aria-label="Review plan change">
              <strong>{actionLabels[kind]}: {englishPlanCard(selected).name} · {cycleLabel(cycle)}</strong>
              <p>{kind === "downgrade"
                ? "This change takes effect immediately. No payment is taken now and no partial refund is issued."
                : `Continue to Moyasar to pay ${billingMoney(amount)}. Your change only takes effect after payment is confirmed.`}</p>
              <div className={s.actions}>
                <button className={s.primary} type="button" disabled={busy} onClick={() => void submit()}>
                  {busy ? "Working…" : kind === "downgrade" ? "Confirm downgrade" : "Continue to Moyasar"}
                </button>
                <button className={s.secondary} type="button" disabled={busy} onClick={() => { setReview(null); setError(""); }}>Cancel</button>
              </div>
            </div>
          )}
          {error && <p className={s.alert} role="alert">{error}</p>}
        </form>
      )}
    </section>
  );
}

export default function BillingWorkspace({ requestedPlan = null }: { requestedPlan?: SellerPlan | null }) {
  const { data, pending, error, refresh } = useSubscription();
  const [changed, setChanged] = useState(false);
  return (
    <>
      <section className={s.panel} aria-labelledby="billing-title">
        <h1 id="billing-title" className={s.heading}>Subscription and billing</h1>
        <p className={s.intro}>Manage your stall’s plan and see its latest subscription invoices.</p>
        {requestedPlan && <p className={s.intro}>Choosing a plan here doesn’t change your subscription. You can also <a className={b.link} href="/en/seller/products/new">add a product</a> first.</p>}
        {pending ? <p role="status">Loading your subscription…</p> : !data ? (
          <><p className={s.alert} role="alert">{errorMessage(error ?? undefined)}</p><button className={s.secondary} onClick={refresh}>Try again</button></>
        ) : (
          <>
            {changed && <p className={b.notice} role="status">Your plan has been updated.</p>}
            {data.promotion && data.subscription.plan === "FREE" && (
              <p className={b.notice}>
                {Date.parse(data.promotion.endsAt) > Date.now()
                  ? `Your Launch promotion ends on ${billingDate(data.promotion.endsAt)}.`
                  : "Your Launch promotion has ended. Choose a plan to restore its paid features."}
              </p>
            )}
            <h2 className={b.detailTitle}>Current plan</h2>
            <dl className={b.plan}>
              <div><dt>Plan</dt><dd>{data.planConfig ? englishPlanCard(data.planConfig).name : planLabel(data.subscription.plan)}</dd></div>
              <div><dt>Status</dt><dd>{statusLabel(data.subscription.status)}</dd></div>
              <div><dt>Billing cycle</dt><dd>{cycleLabel(data.subscription.billingCycle)}</dd></div>
              <div><dt>Monthly rate</dt><dd>{billingMoney(data.subscription.pricePerMonth)}</dd></div>
              <div><dt>Start date</dt><dd>{billingDate(data.subscription.startDate)}</dd></div>
              <div><dt>{data.subscription.status === "GRACE_PERIOD" ? "Grace period ends" : "End date"}</dt><dd>{billingDate(
                data.subscription.status === "GRACE_PERIOD" ? data.subscription.gracePeriodEndsAt : data.subscription.endDate,
              )}</dd></div>
            </dl>
          </>
        )}
      </section>

      {data && (
        <>
          <ChangePlan key={requestedPlan ?? "default"} current={data.subscription} requestedPlan={requestedPlan} onChanged={() => { setChanged(true); refresh(); }} />
          <section id="invoices" className={s.panel} aria-labelledby="billing-invoices-title">
            <h2 className={b.detailTitle} id="billing-invoices-title">Invoice history</h2>
            <p className={s.intro}>The latest 12 invoices for your stall.</p>
            {!data.invoices.length ? <p>No subscription invoices yet.</p> : (
              <ul className={b.list}>
                {data.invoices.map(invoice => (
                  <li key={invoice.id} className={b.invoice}>
                    <div>
                      <strong>{invoiceReference(invoice.id)}</strong>{" "}
                      <span className={b.status}>{statusLabel(invoice.status)}</span>
                      <p>{billingPeriod(invoice.periodYear, invoice.periodMonth)} · {planLabel(invoice.plan)} · {cycleLabel(invoice.billingCycle)}</p>
                      <p>Issued {billingDate(invoice.createdAt)}{invoice.paidAt ? ` · Paid ${billingDate(invoice.paidAt)}` : ""}</p>
                    </div>
                    <div>
                      <span className={b.amount}>{billingMoney(invoice.amount)}</span>
                      <p>
                        {invoice.status === "PAID" ? (
                          <a className={b.link} href={receiptHref(invoice.id)} aria-label={`View receipt ${invoiceReference(invoice.id)}`}>View receipt</a>
                        ) : invoice.status === "PENDING" && invoice.moyasarTxnId ? (
                          <a className={b.link} href={paymentStatusHref(invoice.id)} aria-label={`Check status of ${invoiceReference(invoice.id)}`}>Check payment status</a>
                        ) : null}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </>
  );
}
