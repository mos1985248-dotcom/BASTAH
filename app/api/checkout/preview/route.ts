// app/api/checkout/preview/route.ts
// ⚠️ Endpoint جديد بالكامل (إضافي) — معاينة سعرية فقط، لا يُنشئ طلباً ولا
// يحجز مخزوناً. يُعيد استخدام *نفس* الدوال المستخدمة فعلياً بـ
// /api/checkout (lib/checkout-pricing.ts, lib/tax.ts, lib/platform-settings.ts)
// حتى لا يظهر بصفحة الدفع رقم مختلف عمّا سيُحتسَب فعلياً عند التأكيد.
//
// ملاحظة: مسار الناقل الحقيقي (StoreShipping) يُسجّل صف ShippingRate لكل
// معاينة (orderId فارغ) — تماماً نفس سلوك /api/shipping/rates الموجود
// مسبقاً لهذا الغرض، وليس شيئاً جديداً أُدخل هنا.

import { isSubscriptionInGoodStanding } from "@/lib/subscription-limits";
import { checkoutTiming } from "@/lib/checkout-performance";
import { z } from "zod";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser, AuthError } from "@/lib/auth";
import { checkoutBaseSchema, applyCheckoutRefinements, formatZodError } from "@/lib/validation";
import { checkoutCoupon, checkoutTotals, CouponError } from "@/lib/checkout-coupon";
import { getCodFee } from "@/lib/platform-settings";
import { resolveCheckoutItems, computeShippingCost, CheckoutItemError, ShippingCalcError } from "@/lib/checkout-pricing";

const quoteSchema = checkoutBaseSchema.pick({ storeId: true, items: true, couponCode: true }).extend({ couponOnly: z.literal(true) });
const previewSchema = applyCheckoutRefinements(checkoutBaseSchema.omit({ buyerNotes: true }));

export async function POST(req: NextRequest) {
  const timing=checkoutTiming("checkout-preview");
  try {
    const user = await requireUser(); timing.mark("auth");

    const body = await req.json();
    if (body?.couponOnly === true) {
      const quote = quoteSchema.safeParse(body);
      if (!quote.success) return NextResponse.json({ error: formatZodError(quote.error) }, { status: 400 });
      const { storeId, items, couponCode } = quote.data;
      const { resolved } = await resolveCheckoutItems(storeId, items);
      const subtotal = resolved.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
      return NextResponse.json(await checkoutCoupon(prisma, storeId, couponCode, subtotal));
    }

    const parsed = previewSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: formatZodError(parsed.error) }, { status: 400 });
    const { storeId, items, addressId, paymentMethod, fulfillmentMethod, couponCode } = parsed.data;
    const isPickup = fulfillmentMethod === "PICKUP";

    const subscription = await prisma.storeSubscription.findUnique({ where: { storeId }, select:{hasTaxNumber:true,status:true,store:{select:{city:true,status:true}}} });
    if (!subscription || subscription.store.status !== "ACTIVE" || !isSubscriptionInGoodStanding(subscription.status)) return NextResponse.json({ error: "المتجر غير متاح حالياً" }, { status: 404 });

    // ⚠️ نفس فرع PICKUP بـ/api/checkout بالضبط — لا عنوان، لا شحن إطلاقاً
    const address = isPickup ? null : await prisma.address.findUnique({ where: { id: addressId! } });
    if (!isPickup && (!address || address.userId !== user.id)) {
      return NextResponse.json({ error: "عنوان الشحن غير صالح" }, { status: 400 });
    }

    timing.mark("account");
    const { resolved } = await resolveCheckoutItems(storeId, items);
    timing.mark("items");
    const subtotal = resolved.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
    const shippingCost = isPickup ? 0 : (await computeShippingCost(storeId, resolved, address!, subtotal, subscription.store.city, true)).shippingCost;

    timing.mark("shipping");
    const { discountAmount } = await checkoutCoupon(prisma, storeId, couponCode, subtotal);
    const codFee = await getCodFee(paymentMethod);
    timing.mark("fees");
    return NextResponse.json(checkoutTotals(subtotal, discountAmount, shippingCost, codFee, subscription.hasTaxNumber, paymentMethod),{headers:timing.headers()});
  } catch (err) {
    if (err instanceof AuthError || err instanceof CouponError) return NextResponse.json({ error: err.message }, { status: err.status });
    if (err instanceof CheckoutItemError || err instanceof ShippingCalcError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("[POST /api/checkout/preview]", err);
    return NextResponse.json({ error: "تعذّرت معاينة السعر" }, { status: 500 });
  }
}
