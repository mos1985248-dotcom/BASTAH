export const imagePlanLimits = { FREE: 3, STARTER: 25, GROWTH: 50, PRO: 100 } as const;
export type ImagePlan = keyof typeof imagePlanLimits;

export function imageGenerationEnabled() {
  return process.env.IMAGE_GENERATION_ENABLED?.trim().toLowerCase() === "true";
}

// The free trial does not refresh. Paid usage follows the current Riyadh month.
export function imageUsagePeriod(plan: ImagePlan, window: string) {
  return plan === "FREE" ? { plan: "FREE" as const } : { window };
}
