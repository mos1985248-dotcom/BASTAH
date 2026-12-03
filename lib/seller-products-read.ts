import type { Prisma } from "@prisma/client";

export const sellerProductSelect = {
  id: true, nameAr: true, nameEn: true, slug: true, mainImage: true, price: true, quantity: true,
  status: true, totalSold: true, createdAt: true,
  variants: { select: { id: true, nameAr: true, quantity: true }, orderBy: [{ createdAt: "asc" }, { id: "asc" }] },
} satisfies Prisma.ProductSelect;

type SellerProduct = Prisma.ProductGetPayload<{ select: typeof sellerProductSelect }>;

// A single parameterized read, including all variants and every product status.
// The caller must derive storeId from the authenticated user; never from query parameters.
export function readSellerProducts(db: Prisma.TransactionClient, storeId: string) {
  return db.$queryRaw<SellerProduct[]>`
    SELECT p.id, p."nameAr", p."nameEn", p.slug, p."mainImage", p.price, p.quantity,
           p.status::text AS status, p."totalSold", p."createdAt",
           COALESCE((
             SELECT jsonb_agg(jsonb_build_object('id',v.id,'nameAr',v."nameAr",'quantity',v.quantity)
                      ORDER BY v."createdAt" ASC, v.id ASC)
             FROM product_variants v WHERE v."productId"=p.id
           ), '[]'::jsonb) AS variants
    FROM products p
    WHERE p."storeId" = ${storeId}
    ORDER BY p."createdAt" DESC, p.id DESC
  `;
}
