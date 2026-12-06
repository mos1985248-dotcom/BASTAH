import { prisma } from "@/lib/prisma";
import { publicCategoryName } from "@/src/config/site";

export async function listPublicCategories() {
  const categories = await prisma.category.findMany({
    where: { isActive: true, parentId: null },
    select: { id: true, nameAr: true, nameEn: true, slug: true, image: true },
    orderBy: [{ sortOrder: "asc" }, { nameAr: "asc" }],
  });
  return categories.map(category => ({ ...category, nameAr: publicCategoryName(category.slug, category.nameAr) }));
}
