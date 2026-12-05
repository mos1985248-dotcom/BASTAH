import type { PlanConfig } from "@/components/pricing/plan-types";

const plans = {
  FREE: "Beginning",
  STARTER: "Growth",
  GROWTH: "Launch",
  PRO: "Prosperity",
} satisfies Record<PlanConfig["plan"], string>;

export type SellerPlan = keyof typeof plans;
export const sellerBillingPath = "/en/seller/billing";
export const sellerCreatePath = "/en/seller/create-stall";

export function sellerPlan(value: unknown): SellerPlan | null {
  return typeof value === "string" && Object.hasOwn(plans, value) ? value as SellerPlan : null;
}

export const sellerPlanName = (plan: SellerPlan) => plans[plan];

export function sellerPlanHref(path: typeof sellerBillingPath | typeof sellerCreatePath, plan?: SellerPlan | null) {
  return plan ? path + "?plan=" + plan : path;
}

export function sellerRegisterHref(plan: SellerPlan) {
  return "/en/register?role=seller&plan=" + plan;
}

export function sellerPlanFromDestination(destination: string | null) {
  if (!destination) return null;
  const [path, query] = destination.split("?");
  return path === sellerBillingPath || path === sellerCreatePath ? sellerPlan(new URLSearchParams(query).get("plan")) : null;
}

export function afterOpeningSellerStall(plan: SellerPlan | null) {
  return plan && plan !== "FREE" ? sellerPlanHref(sellerBillingPath, plan) : "/en/seller";
}
