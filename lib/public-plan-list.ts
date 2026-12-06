import { prisma } from "@/lib/prisma";

export function listPublicPlans() {
  return prisma.subscriptionPlanConfig.findMany({
    where: { isActive: true },
    orderBy: { priceMonthly: "asc" },
  });
}
