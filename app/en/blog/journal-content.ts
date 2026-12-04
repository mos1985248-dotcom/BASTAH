import { blogCoverImage } from "@/lib/blog-covers";
import { launchTranslation } from "@/lib/i18n/launch-blog-en";

type JournalPost = {
  slug: string;
  titleAr: string;
  titleEn: string | null;
  excerptEn: string | null;
  contentAr: string;
  contentEn: string | null;
};

export function journalText(post: JournalPost) {
  const bundled = launchTranslation(post.slug, post.contentAr);
  const editorialTitle = post.titleEn?.trim();
  const editorialBody = post.contentEn?.trim();
  return {
    title: editorialTitle || bundled?.title || post.titleAr,
    titleLang: editorialTitle || bundled ? "en" : "ar",
    excerpt: post.excerptEn?.trim() || bundled?.excerpt,
    body: editorialBody || bundled?.content || post.contentAr,
    cover: bundled?.cover,
    translated: Boolean(editorialBody || bundled),
    bundledBody: Boolean(!editorialBody && bundled),
  };
}

function isImageUrl(value: string | null): value is string {
  if (!value || /[\\\u0000-\u0020]/.test(value)) return false;
  if (value.startsWith("/")) return !value.startsWith("//");
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
}

// The four original Arabic editorial covers have type embedded in the image.
const textFreeCovers = new Map([
  ["start-home-business-online", "/images/categories/kitchen.webp"],
  ["pricing-homemade-products", "/images/categories/dates.webp"],
  ["simple-inventory-management", "/images/categories/honey.webp"],
  ["handmade-product-photography", "/images/categories/home-decor.webp"],
]);

export function journalCover(slug: string, coverImage: string | null, bundled?: string) {
  const editorCover = coverImage?.trim() ?? null;
  const cover = bundled || textFreeCovers.get(slug) || blogCoverImage(slug, isImageUrl(editorCover) ? editorCover : null);
  return isImageUrl(cover) ? cover : null;
}

const labels = new Map([
  ["platform-news", "Bastah news"],
  ["success-stories", "Success stories"],
  ["store-management", "Shop management"],
  ["crafts", "Crafts and marketing"],
]);

export function journalCategory(category: string) {
  return labels.get(category);
}

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Riyadh",
});

export function journalDate(date: Date) {
  return dateFormat.format(date);
}
