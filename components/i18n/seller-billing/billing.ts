import type { PlanConfig } from "@/components/pricing/plan-types";
import type { SubscriptionInvoice } from "@/components/dashboard/subscription/invoiceFormat";

export type { SubscriptionInvoice };
export type BillingCycle = "monthly" | "yearly";
export type BillingData = {
  subscription: {
    plan: PlanConfig["plan"];
    status: string;
    billingCycle: BillingCycle;
    startDate: string | null;
    endDate: string | null;
    gracePeriodEndsAt: string | null;
    pricePerMonth: number;
  };
  promotion: { startsAt: string; endsAt: string } | null;
  planConfig: PlanConfig | null;
  invoices: SubscriptionInvoice[];
};

export const planLabels = { FREE: "Beginning", STARTER: "Growth", GROWTH: "Launch", PRO: "Prosperity" } as const;
const planRank = { FREE: 0, STARTER: 1, GROWTH: 2, PRO: 3 } as const;
const statuses = {
  ACTIVE: "Active", TRIAL: "Trial", GRACE_PERIOD: "Grace period", SUSPENDED: "Suspended",
  EXPIRED: "Expired", CANCELLED: "Cancelled", PAID: "Paid", FAILED: "Failed", PENDING: "Awaiting payment",
} as const;

export const billingHref = "/en/seller/billing";
export const paymentStatusHref = (id: string) => `${billingHref}/return?invoiceId=${encodeURIComponent(id)}`;
export const receiptHref = (id: string) => `${billingHref}/invoices/${encodeURIComponent(id)}`;

export function planLabel(plan: string) {
  return Object.hasOwn(planLabels, plan) ? planLabels[plan as keyof typeof planLabels] : "Seller plan";
}
export function statusLabel(status: string) {
  return Object.hasOwn(statuses, status) ? statuses[status as keyof typeof statuses] : "Unknown";
}
export function invoiceReference(id: string) {
  return `INV-${id.slice(-8).toUpperCase()}`;
}
const dates = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "Asia/Riyadh" });
const periods = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
const amounts = new Intl.NumberFormat("en-SA", { style: "currency", currency: "SAR", currencyDisplay: "code" });
export const billingMoney = (amount: number) => amounts.format(amount);
export const billingDate = (date: string | null | undefined) =>
  date && Number.isFinite(Date.parse(date)) ? dates.format(new Date(date)) : "—";
export const billingPeriod = (year: number, month: number) => periods.format(new Date(Date.UTC(year, month - 1, 1)));
export const cycleLabel = (cycle: string) => cycle === "yearly" ? "Annual" : "Monthly";
export const isInvoiceId = (value: string | null): value is string => Boolean(value && /^c[a-z0-9]{24}$/i.test(value));
export const isPlanKey = (value: unknown): value is PlanConfig["plan"] =>
  typeof value === "string" && Object.hasOwn(planRank, value);

export function changeKind(current: BillingData["subscription"], target: PlanConfig["plan"], cycle: BillingCycle) {
  if (target === current.plan && current.status === "ACTIVE" && cycle === current.billingCycle) return "current";
  if (planRank[target] < planRank[current.plan]) return "downgrade";
  if (target === current.plan && cycle === current.billingCycle) return "renew";
  if (target === current.plan) return "cycle";
  return "upgrade";
}

export function paymentPage(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    if (url.protocol === "https:" && !url.username && !url.password && !url.port &&
      (url.hostname === "moyasar.com" || url.hostname.endsWith(".moyasar.com"))) return url.href;
  } catch { /* Reject malformed/untrusted links. */ }
  return null;
}
