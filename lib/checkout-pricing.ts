// lib/checkout-pricing.ts
// يفصل منطقين ثقيلين عن app/api/checkout/route.ts:
// 1) resolveCheckoutItems — يحوّل عناصر الطلب المُرسَلة من العميل (productId
//    + variantId اختياري + quantity) لبيانات موثوقة بالكامل من القاعدة
//    (سعر، اسم، مخزون) — لا نثق بأي سعر يرسله العميل مطلقاً.
// 2) computeShippingCost — نفس منطق حساب الشحن الفعلي كما كان بالضبط،
//    فقط منقول لملف مستقل بدون أي تغيير بالسلوك.

import { prisma } from "./prisma";
import { DEMO_STALL_NOTICE_AR, isDemoStall } from "./demo-stalls";
import { ShippingService, resolveStoreShipping } from "./shipping/service";
import { readBastahCoverage, normalizeCity } from "./shipping/bastah-cities";
import { getBasitaShippingFee } from "./platform-settings";

export interface ResolvedCheckoutItem {
  productId: string;
  variantId: string | null;
  nameAr: string;
  nameEn: string | null;
  image?: string | null;
  unitPrice: number;
  quantity: number;
  requiresShipping: boolean;
  weight: number | null;
}

export class CheckoutItemError extends Error {
  constructor(message: string, public status: number) {
    super(message);
    this.name = "CheckoutItemError";
  }
}

/** يحوّل عناصر الطلب لبيانات موثوقة من القاعدة — يرمي CheckoutItemError برسالة جاهزة للعرض عند أي مشكلة */
export async function resolveCheckoutItems(
  storeId: string,
  items: { productId: string; variantId?: string; quantity: number }[]
): Promise<{ resolved: ResolvedCheckoutItem[]; productNames: Map<string, string> }> {
  const productIds = items.map((i) => i.productId);
  const products = await prisma.product.findMany({
    where: { id: { in: productIds }, storeId, status: "ACTIVE" },
    select: {
      id: true, nameAr: true, nameEn: true, price: true, quantity: true, requiresShipping: true, weight: true, mainImage: true,
      store: { select: { slug: true, isDemo: true } },
      variants: { select: { id: true, nameAr: true, nameEn: true, options: true, price: true, quantity: true, image: true } },
    },
  });
  // Authoritative eligibility check shared by guest and signed-in checkout.
  // Products are scoped to one stall, and no shipping, payment or write has happened.
  const stall = products[0]?.store;
  if (stall && isDemoStall(stall.slug, stall.isDemo)) {
    throw new CheckoutItemError(DEMO_STALL_NOTICE_AR, 403);
  }
  const productMap = new Map(products.map((p) => [p.id, p]));
  const productNames = new Map(products.map((p) => [p.id, p.nameAr]));

  const resolved: ResolvedCheckoutItem[] = [];

  for (const item of items) {
    const product = productMap.get(item.productId);
    if (!product) {
      throw new CheckoutItemError(`منتج غير متاح في هذا المتجر (${item.productId})`, 400);
    }

    let unitPrice = product.price;
    let availableQty = product.quantity;
    let nameAr = product.nameAr;
    let nameEn = product.nameEn?.trim() || null;
    let image = product.mainImage;

    // ⚠️ منتج له متغيرات يُطلب فقط بمتغيّر محدّد — يمنع تجاوز سعر/مخزون المتغيّر بحذف variantId
    if (!item.variantId && product.variants.length > 0) {
      throw new CheckoutItemError(`اختاري الخيار المطلوب لمنتج "${product.nameAr}" قبل إتمام الطلب`, 400);
    }

    if (item.variantId) {
      const variant = product.variants.find((v) => v.id === item.variantId);
      if (!variant) {
        throw new CheckoutItemError(`الخيار المحدَّد غير صالح لمنتج "${product.nameAr}"`, 400);
      }
      unitPrice = variant.price ?? product.price;
      image = variant.image ?? product.mainImage;
      availableQty = variant.quantity;
      const optionLabel = Array.isArray(variant.options) && (variant.options as { name?: string; value?: string }[])[0]?.value;
      nameAr = optionLabel ? `${product.nameAr} - ${optionLabel}` : `${product.nameAr} - ${variant.nameAr}`;
      const variantNameEn = variant.nameEn?.trim();
      if (nameEn || variantNameEn) nameEn = `${nameEn || product.nameAr} — ${variantNameEn || optionLabel || variant.nameAr}`;
    }

    if (availableQty < item.quantity) {
      throw new CheckoutItemError(`الكمية المتوفرة من "${nameAr}" غير كافية`, 409);
    }

    resolved.push({
      productId: item.productId,
      variantId: item.variantId ?? null,
      nameAr,
      nameEn,
      image,
      unitPrice,
      quantity: item.quantity,
      requiresShipping: product.requiresShipping,
      weight: product.weight,
    });
  }

  return { resolved, productNames };
}

export interface ShippingResult {
  shippingCost: number;
  shippingRateLogId: string | null;
}

export class ShippingCalcError extends Error {
  constructor(message: string, public status: number) {
    super(message);
    this.name = "ShippingCalcError";
  }
}

/** نفس منطق حساب الشحن الفعلي (carrier حقيقي أو ShippingZone ثابت للتاجر) — بدون تسعير وهمي */
export async function computeShippingCost(
  storeId: string,
  resolved: ResolvedCheckoutItem[],
  address: { city: string; region: string },
  subtotal: number,
  knownStoreCity?: string | null,
  previewOnly = false
): Promise<ShippingResult> {
  const needsShipping = resolved.some((i) => i.requiresShipping);
  if (!needsShipping) return { shippingCost: 0, shippingRateLogId: null };

  const totalWeightKg = resolved.reduce((sum, item) => sum + (item.weight ?? 0.5) * item.quantity, 0);

  // ⚠️ نستخدم resolveStoreShipping المصدَّرة من service.ts (بدل نسخة
  // مكرّرة هنا) — هي وحدها تعرف كيف تجلب بيانات اعتماد CUSTOM (من
  // ShippingProviderConfig المشترك) بعكس ARAMEX/SPL (credentialsEnc
  // الخاص بالمتجر). نسخة قديمة مكرّرة هنا كانت تفوّت هذا الفرق وتفشل
  // فعلياً على أي شراء حقيقي بشركة CUSTOM.
  let carrierLink: { carrier: string; credentials: Record<string, string> } | null = null;
  try {
    carrierLink = await resolveStoreShipping(storeId);
  } catch {
    carrierLink = null; // لا شركة مربوطة/نشطة — نكمل لمسار ShippingZone الثابت تحت
  }

  if (carrierLink) {
    try {
      const { carrier, credentials } = carrierLink;
      const actualStoreCity = knownStoreCity !== undefined ? knownStoreCity : (await prisma.store.findUnique({ where: { id: storeId }, select: { city: true } }))?.city;
      const storeCity = actualStoreCity ?? address.city;
      const local = credentials.bastahLocal === "true";
      if (local) {
        if (!actualStoreCity || normalizeCity(actualStoreCity) !== normalizeCity(address.city)) throw new ShippingCalcError("بسطة للشحن متاحة للتوصيل داخل المدينة فقط", 422);
        const {city,hasCourier}=await readBastahCoverage(address.city);
        if (!city?.isActive) throw new ShippingCalcError("بسطة للشحن غير متاحة في هذه المدينة حالياً", 422);
        if (!hasCourier) throw new ShippingCalcError("لا يوجد مندوب نشط في هذه المدينة حالياً", 422);
        credentials.flatFee = String(city.flatFee);
        credentials.perKgFee = String(city.perKgFee);
      }
      const basitaFee = local ? 0 : await getBasitaShippingFee();

      const rate = await ShippingService.calculateRate(carrier as any, credentials, { originCity: storeCity, destCity: address.city, weightKg: totalWeightKg });
      const shippingCost = rate.carrierRate + basitaFee;

      // Local fixed pricing is recalculated and logged when the order is actually placed.
      // Preserve external carrier quote logs and all final order financial snapshots.
      if(local && previewOnly) return {shippingCost,shippingRateLogId:null};
      const logged = await prisma.shippingRate.create({
        data: {
          storeId, carrier: carrier as any, destCity: address.city, weightKg: totalWeightKg,
          carrierRate: rate.carrierRate, basitaFee, totalRate: shippingCost,
          currency: rate.currency, estimatedDays: rate.estimatedDays ?? null,
        },
      });
      return { shippingCost, shippingRateLogId: logged.id };
    } catch (shippingErr) {
      if (shippingErr instanceof ShippingCalcError) throw shippingErr;
      console.error("[checkout-carrier-rate-failed]", shippingErr);
      throw new ShippingCalcError("تعذّر حساب تكلفة الشحن من شركة الشحن — حاولي مجدداً لاحقاً", 502);
    }
  }

  const zones = await prisma.shippingZone.findMany({ where: { storeId, isActive: true } });
  const matchingZone = zones.find((z) => z.regions.includes(address.region) || z.regions.includes(address.city));
  if (!matchingZone) {
    throw new ShippingCalcError("هذا المتجر لم يفعّل أي طريقة شحن لمنطقتك بعد", 422);
  }

  const freeShipping = matchingZone.isFree || (matchingZone.minOrderAmt !== null && subtotal >= matchingZone.minOrderAmt);
  return { shippingCost: freeShipping ? 0 : matchingZone.price, shippingRateLogId: null };
}