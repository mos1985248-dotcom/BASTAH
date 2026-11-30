import { randomBytes } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import { SingleFlight } from "./single-flight";
import type { Utm } from "./analytics";

export const productDetailInclude = {
  store: { select: { id:true, nameAr:true, slug:true, city:true, whatsapp:true, isVerified:true,
    logo:true, avgRating:true, totalReviews:true, totalFollowers:true, userId:true, status:true,
    publicInfo:true, subscription:{select:{status:true}} } },
  category:{select:{nameAr:true,slug:true}},
  variants:{orderBy:[{createdAt:"asc"},{id:"asc"}]},
  productImages:{orderBy:{position:"asc"}},
} satisfies Prisma.ProductInclude;
type Detail = Omit<Prisma.ProductGetPayload<{include: typeof productDetailInclude}>, "costPrice">;
const reads = new SingleFlight<Detail | null>(256);

// One parameterized SQL statement, no shared completed cache; authorization
// and stock/price snapshots remain fresh. Explicit public scalar allowlist.
export function getProductDetail(id: string, publicOnly = false): Promise<Detail | null> {
  return reads.run(JSON.stringify([id, publicOnly]), async () => {
    const rows = await prisma.$queryRaw<Detail[]>`
      SELECT p.id, p."storeId", p."storeSectionId", p."categoryId", p."nameAr", p."nameEn", p.slug,
        p."shortDescAr", p."shortDescEn", p."descAr", p."descEn", p.price, p."comparePrice",
        p.sku, p.barcode, p.quantity, p."trackInventory", p."allowBackorder", p."lowStockAlert",
        p."minOrderQty", p."maxOrderQty", p.images, p."mainImage", p."videoUrl", p.weight,
        p."weightUnit", p.width, p.height, p.depth, p."aiGeneratedDesc", p."aiGeneratedImg",
        p."voiceTranscript", p."metaTitle", p."metaDesc", p.tags, p.status, p."isFeatured",
        p."isHandmade", p."requiresShipping", p."avgRating", p."totalReviews", p."totalSold",
        p."viewCount", p."createdAt", p."updatedAt",
        jsonb_build_object(
          'id',s.id,'nameAr',s."nameAr",'slug',s.slug,'city',s.city,'whatsapp',s.whatsapp,
          'isVerified',s."isVerified",'logo',s.logo,'avgRating',s."avgRating",
          'totalReviews',s."totalReviews",'totalFollowers',s."totalFollowers",'userId',s."userId",'status',s.status,
          'publicInfo', CASE WHEN pi.id IS NULL THEN NULL ELSE to_jsonb(pi) ||
            jsonb_build_object('updatedAt',to_char(pi."updatedAt",'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) END,
          'subscription',CASE WHEN ss.id IS NULL THEN NULL ELSE jsonb_build_object('status',ss.status) END
        ) AS store,
        CASE WHEN c.id IS NULL THEN NULL ELSE jsonb_build_object('nameAr',c."nameAr",'slug',c.slug) END AS category,
        COALESCE((SELECT jsonb_agg(to_jsonb(v) || jsonb_build_object(
          'createdAt',to_char(v."createdAt",'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) ORDER BY v."createdAt",v.id)
          FROM product_variants v WHERE v."productId"=p.id),'[]'::jsonb) AS variants,
        COALESCE((SELECT jsonb_agg(to_jsonb(i) || jsonb_build_object(
          'createdAt',to_char(i."createdAt",'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) ORDER BY i.position)
          FROM product_images i WHERE i."productId"=p.id),'[]'::jsonb) AS "productImages"
      FROM products p JOIN stores s ON s.id=p."storeId"
      LEFT JOIN store_subscriptions ss ON ss."storeId"=s.id
      LEFT JOIN store_public_info pi ON pi."storeId"=s.id
      LEFT JOIN categories c ON c.id=p."categoryId"
      WHERE p.id=${id}
        AND (NOT ${publicOnly} OR (p.status='ACTIVE' AND s.status='ACTIVE' AND ss.status IN ('ACTIVE','TRIAL','GRACE_PERIOD')))
    `;
    return rows[0] ?? null;
  });
}

// Same view counter and event semantics in one atomic SQL statement, after
// the response. No order, inventory or payment is modified.
export async function recordProductView(productId:string,storeId:string,utm:Utm) {
  const id="c"+randomBytes(12).toString("hex");
  await prisma.$executeRaw`
    WITH changed AS (
      UPDATE products SET "viewCount"="viewCount"+1
      WHERE id=${productId} AND "storeId"=${storeId}
      RETURNING id,"storeId"
    )
    INSERT INTO analytics_events (id,type,"storeId","productId","utmSource","utmMedium","utmCampaign","createdAt")
    SELECT ${id},'PRODUCT_VIEW',changed."storeId",changed.id,
      ${utm.utmSource??null},${utm.utmMedium??null},${utm.utmCampaign??null},CURRENT_TIMESTAMP
    FROM changed
  `;
}
