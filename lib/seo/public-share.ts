import type { Metadata } from "next";
import { SITE_URL, HOME_SHARE_IMAGE, absoluteShareImage } from "../../src/config/site";

type Locale = "ar" | "en";
type ShareOptions = {
  locale: Locale;
  /** Existing Arabic public route, e.g. /products/123. */
  path: string;
  title: string;
  description: string;
  image?: string | null;
  fallbackImage?: string | null;
};

export function publicAlternates(path: string, locale: Locale, origin = SITE_URL): NonNullable<Metadata["alternates"]> {
  const ar = new URL(path, origin).href;
  const en = new URL(path === "/" ? "/en" : "/en" + path, origin).href;
  return { canonical: locale === "en" ? en : ar, languages: { ar, en, "x-default": ar } };
}

export function publicShareMetadata(options: ShareOptions): Metadata {
  const { locale, path, title, description } = options;
  const siteName = locale === "ar" ? "بسطة مارت" : "Bastah Mart";
  const fallback = absoluteShareImage(HOME_SHARE_IMAGE);
  const primary = absoluteShareImage(options.image);
  const image = primary === fallback ? absoluteShareImage(options.fallbackImage) : primary;
  const alternates = publicAlternates(path, locale);
  const canonical = locale === "en" ? new URL(path === "/" ? "/en" : "/en" + path, SITE_URL).href : new URL(path, SITE_URL).href;
  const summary = description.trim().replace(/\s+/g, " ").slice(0, 200);
  return {
    title: { absolute: title },
    description: summary,
    alternates,
    openGraph: {
      title, description: summary, siteName, url: canonical, type: "website",
      locale: locale === "ar" ? "ar_SA" : "en_GB",
      alternateLocale: locale === "ar" ? "en_GB" : "ar_SA",
      images: [{ url: image, alt: title, ...(image === fallback ? { width: 1200, height: 630 } : {}) }],
    },
    twitter: { card: "summary_large_image", title, description: summary, images: [image] },
  };
}
