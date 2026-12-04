"use client";

import { ArrowLeft, Printer } from "lucide-react";
import s from "@/app/en/seller/seller.module.css";
import b from "./seller-billing.module.css";
import {
  billingDate, billingHref, billingMoney, billingPeriod, cycleLabel, invoiceReference, planLabel,
} from "./billing";
import useSubscription from "./useSubscription";

export default function Receipt({ invoiceId }: { invoiceId: string }) {
  const { data, pending, error, refresh } = useSubscription();
  const invoice = data?.invoices.find(row => row.id === invoiceId && row.status === "PAID");
  const back = <a className={b.link} href={billingHref + "#invoices"}><ArrowLeft size={15} aria-hidden="true" /> Invoice history</a>;
  if (pending) return <section className={s.panel}>{back}<p role="status">Loading receipt…</p></section>;
  if (!invoice) return <section className={s.panel}>{back}<p role="alert">{error !== null
    ? "We couldn’t load your subscription receipts." : "We couldn’t find a paid receipt among your latest 12 invoices."}</p>
    {error !== null && <button className={s.secondary} type="button" onClick={refresh}>Try again</button>}
  </section>;

  return (
    <section className={s.panel}>
      <div className={s.actions} data-seller-receipt-actions>{back}<button className={s.secondary} onClick={() => window.print()} type="button">
        <Printer size={17} aria-hidden="true" /> Print or save as PDF
      </button></div>
      <article className={b.paper} data-seller-receipt aria-labelledby="receipt-title">
        <p>Bastah Mart</p>
        <h1 id="receipt-title" className={s.heading}>Subscription payment receipt</h1>
        <p><strong>{invoiceReference(invoice.id)}</strong> · Paid</p>
        <dl className={b.details}>
          <div><dt>Plan</dt><dd>{planLabel(invoice.plan)}</dd></div>
          <div><dt>Billing period</dt><dd>{billingPeriod(invoice.periodYear, invoice.periodMonth)} · {cycleLabel(invoice.billingCycle)}</dd></div>
          <div><dt>Issued</dt><dd>{billingDate(invoice.createdAt)}</dd></div>
          <div><dt>Paid</dt><dd>{billingDate(invoice.paidAt)}</dd></div>
          {invoice.moyasarTxnId && <div><dt>Payment reference</dt><dd><bdi>{invoice.moyasarTxnId}</bdi></dd></div>}
          <div><dt>Amount paid</dt><dd className={b.amount}>{billingMoney(invoice.amount)}</dd></div>
        </dl>
        <p>This is a payment receipt, not a tax invoice.</p>
      </article>
    </section>
  );
}
