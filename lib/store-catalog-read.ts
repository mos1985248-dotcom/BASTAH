import { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
const orders:Record<string,Prisma.Sql>={
 popular:Prisma.sql`p."totalSold" DESC,p.id DESC`,
 newest:Prisma.sql`p."createdAt" DESC,p.id DESC`,
 price_asc:Prisma.sql`p.price ASC,p.id DESC`,
 price_desc:Prisma.sql`p.price DESC,p.id DESC`,
 rating:Prisma.sql`p."avgRating" DESC,p.id DESC`,
};
export async function readStoreCatalog(storeId:string,sort:string,page:number,limit:number){
  const order=orders[sort];
  if(!order)throw Error("Invalid catalog sort");
  // One read round trip, including total even on empty/out-of-range pages.
  // No completed cache for store-specific product prices or availability.
  const rows=await prisma.$queryRaw<{products:{
    id:string;nameAr:string;nameEn:string|null;slug:string;mainImage:string|null;
    price:number;comparePrice:number|null;avgRating:number;totalReviews:number;
    totalSold:number;isHandmade:boolean;quantity:number;
    store:{id:string;nameAr:string;slug:string;city:string|null}
  }[];total:number}[]>`
    WITH eligible AS (
      SELECT s.id,s."nameAr",s.slug,s.city FROM stores s
      JOIN store_subscriptions ss ON ss."storeId"=s.id
      WHERE s.id=${storeId} AND s.status='ACTIVE' AND ss.status IN ('ACTIVE','TRIAL','GRACE_PERIOD')
    ), page_items AS (
      SELECT p.id,p."nameAr",p."nameEn",p.slug,p."mainImage",p.price,p."comparePrice",
        p."avgRating",p."totalReviews",p."totalSold",p."isHandmade",p.quantity,
        jsonb_build_object('id',s.id,'nameAr',s."nameAr",'slug',s.slug,'city',s.city) AS store,
        row_number() OVER (ORDER BY ${order}) AS ordinal
      FROM products p JOIN eligible s ON s.id=p."storeId"
      WHERE p.status='ACTIVE'
      ORDER BY ${order} LIMIT ${limit} OFFSET ${(page-1)*limit}
    )
    SELECT COALESCE((SELECT jsonb_agg(to_jsonb(x)-'ordinal' ORDER BY x.ordinal) FROM page_items x),'[]'::jsonb) AS products,
      (SELECT count(*)::int FROM products p JOIN eligible s ON s.id=p."storeId" WHERE p.status='ACTIVE') AS total
  `;
  return rows[0];
}
