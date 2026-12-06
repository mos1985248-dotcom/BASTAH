import { assertStoreFeature } from "@/lib/feature-access";
// app/api/products/route.ts

import { NextRequest, NextResponse } from "next/server";
import { PublicReadCache } from "@/lib/public-read-cache";
import { SingleFlight } from "@/lib/single-flight";
import { prisma } from "@/lib/prisma";
import { readSellerProducts } from "@/lib/seller-products-read";
import { dashboardReadHeaders } from "@/lib/dashboard-read-timing";
import { pricingRecord, productPricingSchema } from "@/lib/pricing/storage";
import { requireActiveStore, requireUser, AuthError } from "@/lib/auth";
import { assertCanAddProduct, PlanLimitError, GOOD_STANDING_STATUSES } from "@/lib/subscription-limits";
import { createProductSchema, listProductsQuerySchema, formatZodError } from "@/lib/validation";
import type { Prisma } from "@prisma/client";
import { availabilityPage } from "@/lib/catalog-availability";

import { translatePublicCatalogFields } from "@/lib/i18n/public-catalog-translation";

function excerpt(text: string | null | undefined) {
  const normalized = text?.trim().replace(/\s+/g, " ");
  if (!normalized || normalized.length <= 220) return normalized;
  const slice = normalized.slice(0, 220);
  const boundary = slice.lastIndexOf(" ");
  return slice.slice(0, boundary > 180 ? boundary : slice.length).trimEnd() + "…";
}

const SORT_MAP: Record<string, Prisma.ProductOrderByWithRelationInput> = {
  popular: { totalSold: "desc" },
  newest: { createdAt: "desc" },
  price_asc: { price: "asc" },
  price_desc: { price: "desc" },
  rating: { avgRating: "desc" },
};

async function listPublicProducts(
  where: Prisma.ProductWhereInput, sort: string, page: number, limit: number, english: boolean,
  availability?: "first" | "in_stock",
) {
  const skip = (page - 1) * limit;
  const orderBy: Prisma.ProductOrderByWithRelationInput[] = [SORT_MAP[sort], { id: "desc" }];
  const select = {
    id: true, nameAr: true, nameEn: true,
    shortDescAr: english, shortDescEn: english, descAr: english, descEn: english,
    slug: true, mainImage: true, price: true, comparePrice: true, avgRating: true,
    totalReviews: true, totalSold: true, isHandmade: true, quantity: true,
    store: { select: { id: true, nameAr: true, nameEn: true, slug: true, isDemo: true, city: true } },
  } as const;
  if (availability !== "first") {
    const [products, total] = await Promise.all([
      prisma.product.findMany({ where, select, orderBy, skip, take: limit }),
      prisma.product.count({ where }),
    ]);
    return { products, total };
  }

  // Product.quantity is the authoritative rollup of variant stock.
  return prisma.$transaction(async (db) => {
    const stocked = { ...where, quantity: { gt: 0 } };
    const [available, total] = await Promise.all([db.product.count({ where: stocked }), db.product.count({ where })]);
    const { availableTake, unavailableSkip, unavailableTake } = availabilityPage(available, skip, limit);
    const [availableProducts, unavailableProducts] = await Promise.all([
      availableTake ? db.product.findMany({ where: stocked, orderBy, select, skip, take: availableTake }) : [],
      unavailableTake && skip + availableTake < total ? db.product.findMany({
        where: { ...where, quantity: { lte: 0 } }, select, orderBy, skip: unavailableSkip, take: unavailableTake,
      }) : [],
    ]);
    return { products: [...availableProducts, ...unavailableProducts], total };
  }, { isolationLevel: "RepeatableRead" });
}

// Only the anonymous, unfiltered first page is eligible. Keep a short,
// bounded serialized snapshot; no Next data-cache disk read per request.
const publicCatalog = new PublicReadCache<string>(64, 5000);
// Coalesce concurrent identical public reads, never retain completed results here.
const publicReads = new SingleFlight<Awaited<ReturnType<typeof listPublicProducts>>>(128);

// ── GET /api/products — قائمة عامة، أو "view=seller" لمتجر التاجر نفسه ──
// view=seller يتجاوز فلتر status=ACTIVE العام لأن التاجر يحتاج رؤية
// مسوّداته ومنتجاته المؤرشفة أيضاً — وليس فقط ما يراه المشتري.
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const view = searchParams.get("view");

  if (view === "seller") {
    try {
      const started = performance.now();
      const user = await requireUser();
      const authenticated = performance.now();
      if (!user.store) {
        return NextResponse.json({ error: "لا يوجد متجر مرتبط بحسابك" }, { status: 403 });
      }
      const products = await readSellerProducts(prisma, user.store.id);
      return NextResponse.json({ products }, { headers: dashboardReadHeaders("seller-products", started, authenticated) });
    } catch (err) {
      if (err instanceof AuthError) {
        return NextResponse.json({ error: err.message }, { status: err.status });
      }
      console.error("[GET /api/products?view=seller]", err);
      return NextResponse.json({ error: "حدث خطأ في جلب منتجاتك" }, { status: 500 });
    }
  }

  const english = searchParams.get("locale") === "en";
  const parsed = listProductsQuerySchema.safeParse(Object.fromEntries(searchParams));
  if (!parsed.success) {
    return NextResponse.json({ error: formatZodError(parsed.error) }, { status: 400 });
  }
  const { page, limit, storeId, storeSectionId, category, city, search, minPrice, maxPrice, sort, availability } = parsed.data;

  // ⚠️ فلتر متجر منفصل بنوع صريح — تعديله تدريجياً (city لاحقاً) بدل
  // تضمينه مباشرة داخل where وتعديله بالسبريد (...where.store) كان يُربك
  // استدلال TypeScript لنوع الحقل الجديد المُضاف (city) ويُرجعه undefined
  const storeFilter: Prisma.StoreWhereInput = {
    status: "ACTIVE", // لا نُظهر منتجات متجر معلّق إدارياً حتى لو المنتج نفسه ACTIVE
    subscription: { status: { in: GOOD_STANDING_STATUSES } }, // ولا منتجات اشتراك منتهي/معلّق عن الدفع
  };
  if (city) storeFilter.city = { equals: city, mode: "insensitive" };

  const where: Prisma.ProductWhereInput = {
    status: "ACTIVE",
    store: storeFilter,
  };
  if (storeSectionId && !storeId) {
    return NextResponse.json({ error: "حدد المتجر لعرض منتجات القسم" }, { status: 400 });
  }
  if (availability === "in_stock") where.quantity = { gt: 0 };
  if (storeId) where.storeId = storeId;
  if (storeSectionId) where.storeSectionId = storeSectionId;
  if (category) where.category = { slug: category, isActive: true };
  if (search) {
    where.OR = [
      { nameAr: { contains: search, mode: "insensitive" } },
      { nameEn: { contains: search, mode: "insensitive" } },
    ];
  }
  if (minPrice !== undefined || maxPrice !== undefined) {
    where.price = {
      ...(minPrice !== undefined ? { gte: minPrice } : {}),
      ...(maxPrice !== undefined ? { lte: maxPrice } : {}),
    };
  }

  try {
    const started = performance.now();
    const firstPublicPage = page === 1 && !storeId && !storeSectionId && !category && !city && !search &&
      minPrice === undefined && maxPrice === undefined && !view && availability !== "in_stock";
    const cacheable = !english && firstPublicPage && !req.headers.has("cookie") && !req.headers.has("authorization");
    const key = JSON.stringify([where, sort, page, limit, english, availability]);
    const load = () => publicReads.run(key, () => listPublicProducts(where, sort, page, limit, english, availability));
    const serialize = async () => {
      const { products, total } = await load();
      const localized = english ? await translatePublicCatalogFields("product", products.map(p => ({
        name: { ar: p.nameAr, en: p.nameEn },
        excerpt: { ar: excerpt(p.shortDescAr?.trim() || p.descAr), en: excerpt(p.shortDescEn?.trim() || p.descEn) },
      }))) : null;
      const entries = localized ? products.map(({ shortDescAr, shortDescEn, descAr, descEn, ...p }, index) => ({
        ...p, nameEn: p.nameEn?.trim() || (localized[index].name !== p.nameAr.trim() ? localized[index].name : null),
        excerpt: localized[index].excerpt,
      })) : products;
      return JSON.stringify({ products: entries, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
    };
    const body = cacheable ? await publicCatalog.get(key, serialize) : await serialize();
    const timing = `catalog;dur=${(performance.now() - started).toFixed(1)}`;
    return new NextResponse(body, {
      headers: cacheable
        ? { "Content-Type": "application/json", "Cache-Control": "public, max-age=0, must-revalidate", "Vercel-CDN-Cache-Control": "public, s-maxage=10", "Server-Timing": timing }
        : { "Content-Type": "application/json", "Cache-Control": "private, no-store", "Server-Timing": timing },
    });
  } catch (err) {
    console.error("[GET /api/products]", err);
    return NextResponse.json({ error: "حدث خطأ في جلب المنتجات" }, { status: 500 });
  }
}

// ── POST /api/products — إضافة منتج (يتحقق من حد الباقة) ──
export async function POST(req: NextRequest) {
  try {
    const { storeId } = await requireActiveStore();

    const body = await req.json();
    const pricing = productPricingSchema.optional().safeParse(body?.pricing);
    if (!pricing.success) {
      return NextResponse.json({ error: formatZodError(pricing.error) }, { status: 400 });
    }
    const parsed = createProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: formatZodError(parsed.error) }, { status: 400 });
    }
    const data = parsed.data;
    if (data.categoryId && !(await prisma.category.findFirst({ where: { id: data.categoryId, isActive: true, parentId: null }, select: { id: true } }))) {
      return NextResponse.json({ error: "فئة المنتج غير متاحة" }, { status: 400 });
    }
    if (data.storeSectionId && !(await prisma.storeSection.findUnique({
      where: { storeId_id: { storeId, id: data.storeSectionId } }, select: { id: true },
    }))) {
      return NextResponse.json({ error: "قسم المتجر غير متاح" }, { status: 400 });
    }
    if (pricing.data) await assertStoreFeature(storeId, "pricing");
    const record = pricing.data ? pricingRecord(pricing.data) : undefined;

    const baseSlug = data.nameAr.trim().replace(/\s+/g, "-").slice(0, 60);
    const slug = `${baseSlug}-${Math.random().toString(36).slice(2, 7)}`;

    const product = await prisma.$transaction(async tx => {
      await tx.$queryRaw`SELECT id FROM stores WHERE id = ${storeId} FOR UPDATE`;
      await assertCanAddProduct(storeId, tx);
      const created = await tx.product.create({
        data: { ...data, storeId, slug, ...(record && { pricing: { create: record } }) },
        select: { id: true, nameAr: true, slug: true, status: true, price: true },
      });
      await tx.store.update({ where: { id: storeId }, data: { totalProducts: { increment: 1 } } });
      return created;
    });

    return NextResponse.json({ product }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    if (err instanceof PlanLimitError) {
      return NextResponse.json(
        { error: err.message, upgradeRequired: err.upgradeRequired },
        { status: 403 }
      );
    }
    console.error("[POST /api/products]", err);
    return NextResponse.json({ error: "حدث خطأ غير متوقع" }, { status: 500 });
  }
}
