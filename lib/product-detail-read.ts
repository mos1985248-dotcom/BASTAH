import { randomBytes } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import { SingleFlight } from "./single-flight";
import type { Utm } from "./analytics";

export const productDetailInclude = {
  store: { select: { id:true, nameAr:true, nameEn:true, slug:true, isDemo:true, city:true, whatsapp:true, isVerified:true,
    logo:true, coverImage:true, avgRating:true, totalReviews:true, totalFollowers:true, userId:true, status:true,
    publicInfo:true, subscription:{select:{status:true}} } },
  category:{select:{nameAr:true,nameEn:true,slug:true}},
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
          'id',s.id,'nameAr',s."nameAr",'nameEn',s."nameEn",'slug',s.slug,'isDemo',s."isDemo",'city',s.city,'whatsapp',s.whatsapp,
          'isVerified',s."isVerified",'logo',s.logo,'coverImage',s."coverImage",'avgRating',s."avgRating",
          'totalReviews',s."totalReviews",'totalFollowers',s."totalFollowers",'userId',s."userId",'status',s.status,
          'publicInfo', CASE WHEN pi.id IS NULL THEN NULL ELSE to_jsonb(pi) ||
            jsonb_build_object('updatedAt',to_char(pi."updatedAt",'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) END,
          'subscription',CASE WHEN ss.id IS NULL THEN NULL ELSE jsonb_build_object('status',ss.status) END
        ) AS store,
        CASE WHEN c.id IS NULL THEN NULL ELSE jsonb_build_object('nameAr',c."nameAr",'nameEn',c."nameEn",'slug',c.slug) END AS category,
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

// Batch best-effort view analytics in a warm process. Each accepted view
// retains its own event and attribution; counters and events commit atomically.
type View = { id:string; productId:string; storeId:string; utmSource:string|null; utmMedium:string|null; utmCampaign:string|null };
type PendingView = { view:View; resolve:()=>void; reject:(error:unknown)=>void };
const MAX_BATCH = 64;
const MAX_PENDING = 2048;
const pendingViews: PendingView[] = [];
let flushing = false;
let flushTimer: ReturnType<typeof setTimeout> | undefined;

async function writeViewBatch(views: View[]) {
  await prisma.$executeRaw`
    WITH input AS MATERIALIZED (
      SELECT * FROM jsonb_to_recordset(${JSON.stringify(views)}::jsonb)
      AS v(id text, "productId" text, "storeId" text, "utmSource" text, "utmMedium" text, "utmCampaign" text)
    ), counts AS (
      SELECT "productId", "storeId", count(*)::int AS n
      FROM input GROUP BY "productId", "storeId"
    ), locked AS MATERIALIZED (
      SELECT p.id, p."storeId", c.n
      FROM products p JOIN counts c ON p.id=c."productId" AND p."storeId"=c."storeId"
      ORDER BY p.id FOR UPDATE OF p
    ), changed AS (
      UPDATE products p SET "viewCount"=p."viewCount"+locked.n
      FROM locked WHERE p.id=locked.id AND p."storeId"=locked."storeId"
      RETURNING p.id,p."storeId"
    )
    INSERT INTO analytics_events (id,type,"storeId","productId","utmSource","utmMedium","utmCampaign","createdAt")
    SELECT input.id,'PRODUCT_VIEW',changed."storeId",changed.id,
      input."utmSource",input."utmMedium",input."utmCampaign",CURRENT_TIMESTAMP
    FROM input JOIN changed ON changed.id=input."productId" AND changed."storeId"=input."storeId"
  `;
}
function scheduleViewFlush() {
  if (flushing || flushTimer || !pendingViews.length) return;
  flushTimer=setTimeout(() => { flushTimer=undefined; void flushViews(); }, pendingViews.length>=MAX_BATCH?0:15);
}
async function flushViews() {
  if(flushing || !pendingViews.length) return;
  flushing=true;
  try {
    const batch=pendingViews.splice(0,MAX_BATCH);
    try {
      await writeViewBatch(batch.map(x=>x.view));
      for(const x of batch) x.resolve();
    } catch(error) {
      for(const x of batch) x.reject(error);
    }
  } finally {
    flushing=false;
    scheduleViewFlush();
  }
}
export function recordProductView(productId:string,storeId:string,utm:Utm): Promise<void> {
  // Bound nonessential telemetry backlog under sustained overload. The caller
  // already treats failures as best-effort and logs them; never fail a purchase.
  if(pendingViews.length>=MAX_PENDING) return Promise.reject(new Error("Product-view telemetry queue full"));
  return new Promise((resolve,reject)=>{
    pendingViews.push({view:{id:"c"+randomBytes(12).toString("hex"),productId,storeId,
      utmSource:utm.utmSource??null,utmMedium:utm.utmMedium??null,utmCampaign:utm.utmCampaign??null},resolve,reject});
    if(!flushing && pendingViews.length>=MAX_BATCH && flushTimer){
      clearTimeout(flushTimer); flushTimer=undefined;
    }
    scheduleViewFlush();
  });
}
