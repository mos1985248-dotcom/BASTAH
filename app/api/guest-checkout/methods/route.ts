import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { isSubscriptionInGoodStanding } from "@/lib/subscription-limits";
export async function GET(req: NextRequest) {
  const no = () => NextResponse.json({ bankTransfer: false, electronic: false }, { headers: { "Cache-Control": "no-store" } });
  if (process.env.GUEST_CHECKOUT_ENABLED !== "true") return no();
  const parsed = z.string().cuid().safeParse(req.nextUrl.searchParams.get("storeId"));
  if (!parsed.success) return no();
  const s = await prisma.storeSubscription.findUnique({ where: { storeId: parsed.data }, select: { status: true, bankTransferEnabled: true, bankTransferIban: true, bankTransferAccountHolder: true, bankTransferBankName: true, merchantMoyasarSecretKeyEnc: true, merchantGatewayWebhookSecret: true, store: { select: { status: true } } } });
  const active = Boolean(s && s.store.status === "ACTIVE" && isSubscriptionInGoodStanding(s.status));
  return NextResponse.json({ bankTransfer: Boolean(active && process.env.GUEST_BANK_TRANSFER_ENABLED === "true" && s?.bankTransferEnabled && s.bankTransferIban && s.bankTransferAccountHolder && s.bankTransferBankName), electronic: Boolean(active && process.env.GUEST_MOYASAR_ENABLED === "true" && s?.merchantMoyasarSecretKeyEnc && s.merchantGatewayWebhookSecret) }, { headers: { "Cache-Control": "no-store" } });
}
