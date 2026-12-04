"use client";

import { useEffect, useState } from "react";
import s from "@/app/en/seller/seller.module.css";
import { billingHref, isInvoiceId, receiptHref } from "./billing";

type Result = "checking" | "paid" | "pending" | "failed" | "error" | "invalid";
const messages: Record<Result, string> = {
  checking: "Checking your payment with Moyasar…",
  paid: "Your payment is confirmed. You can view the receipt below.",
  pending: "Your payment is not confirmed yet. Check again in a moment. Don’t make a second payment while it’s pending.",
  failed: "This invoice is not paid. Return to billing to review your options.",
  error: "We couldn’t confirm the payment status. Check your invoice history or try again.",
  invalid: "This payment link doesn’t contain a valid invoice reference.",
};

export default function PaymentStatus({ invoiceId }: { invoiceId: string | null }) {
  const valid = isInvoiceId(invoiceId);
  const [status, setStatus] = useState<Result>("checking");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!isInvoiceId(invoiceId)) return;
    const controller = new AbortController();
    let active = true;
    fetch("/api/subscription/verify-payment", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ invoiceId }),
      signal: controller.signal,
    })
      .then(async response => {
        if (!response.ok) throw new Error();
        const body = await response.json();
        if (active) setStatus(body.invoiceStatus === "PAID" ? "paid"
          : body.invoiceStatus === "PENDING" ? "pending" : body.invoiceStatus === "FAILED" ? "failed" : "error");
      })
      .catch(() => { if (active) setStatus("error"); });
    return () => { active = false; controller.abort(); };
  }, [invoiceId, attempt]);

  const result = valid ? status : "invalid";
  return (
    <section className={s.panel}>
      <h1 className={s.heading}>Subscription payment status</h1>
      <p role={result === "error" || result === "invalid" ? "alert" : "status"}>{messages[result]}</p>
      <div className={s.actions}>
        {result === "paid" && valid && <a className={s.primary} href={receiptHref(invoiceId)}>View receipt</a>}
        {(result === "pending" || result === "error") && <button className={s.primary} type="button" onClick={() => {
          setStatus("checking"); setAttempt(attempt => attempt + 1);
        }}>Check again</button>}
        <a className={s.secondary} href={billingHref + "#invoices"}>Back to billing</a>
      </div>
    </section>
  );
}
