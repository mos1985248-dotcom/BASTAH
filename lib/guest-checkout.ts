import { z } from "zod";
import { normalizeSaudiMobile } from "./phone";
import { checkoutBaseSchema } from "./validation";
import { prisma } from "./prisma";
import { resolveCheckoutItems, computeShippingCost, CheckoutItemError } from "./checkout-pricing";
import { checkoutTotals } from "./checkout-coupon";
import { getCodFee } from "./platform-settings";
import { isSubscriptionInGoodStanding } from "./subscription-limits";

export const guestQuoteSchema = checkoutBaseSchema.pick({storeId:true,items:true}).extend({
  name:z.string().trim().min(2).max(100),
  phone:z.string().max(30).transform(v=>normalizeSaudiMobile(v)).refine(v=>v!==null,"رقم الجوال السعودي غير صالح"),
  city:z.string().trim().min(2).max(100),
  region:z.string().trim().min(2).max(100),
  address:z.string().trim().min(5).max(300),
  paymentMethod: z.enum(["CASH_ON_DELIVERY", "BANK_TRANSFER", "CREDIT_CARD"]),
});

export async function guestQuote(data: z.infer<typeof guestQuoteSchema>,previewOnly=false) {
  const sub = await prisma.storeSubscription.findUnique({
    where: { storeId: data.storeId },
    select: { status: true, hasTaxNumber: true, bankTransferEnabled: true, bankTransferIban: true, bankTransferAccountHolder: true, bankTransferBankName: true, merchantMoyasarSecretKeyEnc: true, merchantGatewayWebhookSecret: true, store: { select: { status: true, city: true } } },
  });
  if (!sub || sub.store.status !== "ACTIVE" || !isSubscriptionInGoodStanding(sub.status)) {
    throw new CheckoutItemError("المتجر غير متاح حالياً", 422);
  }
  if (data.paymentMethod === "BANK_TRANSFER" &&
    (process.env.GUEST_BANK_TRANSFER_ENABLED !== "true" || !sub.bankTransferEnabled ||
      !sub.bankTransferIban || !sub.bankTransferAccountHolder || !sub.bankTransferBankName)) {
    throw new CheckoutItemError("التحويل البنكي غير متاح لهذه البسطة حالياً", 422);
  }
  if (data.paymentMethod === "CREDIT_CARD" && (process.env.GUEST_MOYASAR_ENABLED !== "true" || !sub.merchantMoyasarSecretKeyEnc || !sub.merchantGatewayWebhookSecret)) {
    throw new CheckoutItemError("الدفع الإلكتروني غير متاح لهذه البسطة حالياً", 422);
  }
  const { resolved, productNames } = await resolveCheckoutItems(data.storeId, data.items);
  const subtotal = resolved.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const { shippingCost, shippingRateLogId } = await computeShippingCost(data.storeId, resolved, data, subtotal, sub.store.city,previewOnly);
  const codFee = await getCodFee(data.paymentMethod);
  const totals = checkoutTotals(subtotal, 0, shippingCost, codFee, sub.hasTaxNumber, data.paymentMethod);
  if (data.paymentMethod === "CREDIT_CARD" && Math.round(totals.total * 100) < 100) throw new CheckoutItemError("الحد الأدنى للدفع الإلكتروني ريال واحد", 422);
  return { totals, resolved, productNames, shippingRateLogId };
}
