import { readFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
import { blogCoverImage } from "@/lib/blog-covers";
import { prisma } from "@/lib/prisma";
import { storeRouteSlug } from "@/lib/i18n/store-route-slug";
import { GOOD_STANDING_STATUSES } from "@/lib/subscription-limits";
import { shareImageSource } from "@/lib/share-image-source";
import { SHARE_WIDTH, SHARE_HEIGHT } from "@/lib/share-metadata";
import { absoluteShareImage, SHARE_ORIGINS } from "@/src/config/site";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const MAX_BYTES = 6 * 1024 * 1024;

async function publicImages(kind: string, id: string): Promise<(string | null)[]> {
  if (kind === "stall") {
    const slug = storeRouteSlug(id);
    const row = slug && await prisma.store.findFirst({
      where: { slug, status: "ACTIVE" }, select: { coverImage: true, logo: true },
    });
    return row ? [row.coverImage, row.logo] : [];
  }
  if (kind === "product") {
    const row = await prisma.product.findFirst({
      where: { id, status: "ACTIVE", store: { status: "ACTIVE", subscription: { status: { in: GOOD_STANDING_STATUSES } } } },
      select: { mainImage: true, images: true, store: { select: { coverImage: true } },
        productImages: { orderBy: { position: "asc" }, take: 1, select: { url: true } } },
    });
    return row ? [row.mainImage, row.productImages[0]?.url ?? null, row.images[0] ?? null, row.store.coverImage] : [];
  }
  if (kind === "article") {
    const row = await prisma.blogPost.findFirst({ where: { slug: id, isPublished: true }, select: { coverImage: true } });
    return row ? [blogCoverImage(id, row.coverImage)] : [];
  }
  return [];
}

async function readImage(value: string | null): Promise<Buffer | null> {
  const source = shareImageSource(value);
  if (!source) return null;
  if ("path" in source) return readFile(join(process.cwd(), "public", source.path));
  const response = await fetch(source.url, { cache: "no-store", redirect: "error", signal: AbortSignal.timeout(3500) });
  if (!response.ok || !response.body ||
      !/^(image\/(jpeg|webp|png))(?:;|$)/i.test(response.headers.get("content-type") ?? "") ||
      Number(response.headers.get("content-length")) > MAX_BYTES) return null;
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let bytes = 0;
  for (;;) {
    const { value: chunk, done } = await reader.read();
    if (done) break;
    bytes += chunk.length;
    if (bytes > MAX_BYTES) { await reader.cancel(); return null; }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks, bytes);
}

export async function GET(_req: Request, { params }: { params: Promise<{ kind: string; id: string }> }) {
  const { kind, id } = await params;
  if (id.length > 250 || !["stall", "product", "article"].includes(kind)) return new Response(null, { status: 404 });
  const headers = { "cache-control": "no-store", "x-robots-tag": "noindex" };
  try {
    for (const url of await publicImages(kind, id)) {
      try {
        const source = await readImage(url);
        if (!source || source.length > MAX_BYTES) continue;
        const jpeg = await sharp(source, { limitInputPixels: 20_000_000 }).rotate()
          .resize(SHARE_WIDTH, SHARE_HEIGHT, { fit: "cover", position: "centre" })
          .jpeg({ quality: 83 }).toBuffer();
        return new Response(new Uint8Array(jpeg), { headers: { ...headers, "content-type": "image/jpeg" } });
      } catch { /* Try the next public cover, then the standard share image. */ }
    }
  } catch { /* Do not disclose database details or block sharing on an image error. */ }
  return new Response(null, { status: 307, headers: { ...headers, location: absoluteShareImage(null, SHARE_ORIGINS.images) } });
}
