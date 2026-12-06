import type { Metadata } from "next";
import { absoluteShareImage, HAS_PUBLIC_SITE_ORIGIN, SHARE_ORIGINS, SITE_INDEXING_ENABLED } from "@/src/config/site";

export const SHARE_WIDTH = 1200;
export const SHARE_HEIGHT = 630;
type Locale = "ar" | "en";
type Paths = { ar: string; en: string };
const BRAND = { ar: "بسطة مارت", en: "Bastah Mart" };
const TAG = { ar: "ar_SA", en: "en_US" };

export function pageDescription(value: string | undefined | null, fallback: string): string {
  const text = value?.replace(/\s+/g, " ").trim() || fallback;
  const chars = Array.from(text);
  return chars.length <= 180 ? text : chars.slice(0, 179).join("").trimEnd() + "…";
}

export function shareMetadata({ locale, path, paths, title, description, image, type = "website", noindex = false }: {
  locale: Locale;
  path: string;
  paths?: Paths;
  title: string;
  description: string;
  image?: string;
  type?: "website" | "article";
  noindex?: boolean;
}): Metadata {
  const url = (p: string) => new URL(p, SHARE_ORIGINS.canonical).href;
  const canonical = HAS_PUBLIC_SITE_ORIGIN ? url(path) : undefined;
  const imageUrl = absoluteShareImage(image, SHARE_ORIGINS.images);
  const brand = BRAND[locale];
  const fullTitle = title.includes(brand) ? title : `${title} | ${brand}`;
  return {
    title: { absolute: fullTitle },
    description,
    alternates: canonical ? {
      canonical,
      ...(paths ? { languages: { ar: url(paths.ar), en: url(paths.en), "x-default": url(paths.ar) } } : {}),
    } : undefined,
    openGraph: {
      type, url: canonical, title: fullTitle, description, siteName: brand,
      locale: TAG[locale], ...(paths ? { alternateLocale: [TAG[locale === "ar" ? "en" : "ar"]] } : {}),
      images: [{ url: imageUrl, width: SHARE_WIDTH, height: SHARE_HEIGHT, alt: title }],
    },
    twitter: { card: "summary_large_image", title: fullTitle, description, images: [{ url: imageUrl, alt: title }] },
    ...(noindex || !SITE_INDEXING_ENABLED ? { robots: { index: false, follow: false } } : {}),
  };
}

export function bilingualMetadata(locale: Locale, path: string, info: {
  title: string; description: string; type?: "website" | "article"; image?: string; noindex?: boolean;
}): Metadata {
  const paths = { ar: path, en: path === "/" ? "/en" : "/en" + path };
  return shareMetadata({ locale, path: paths[locale], paths, ...info });
}

export function unpublishedMetadata(locale: Locale): Metadata {
  return {
    title: { absolute: BRAND[locale] },
    description: null,
    alternates: null,
    robots: { index: false, follow: false },
    openGraph: null,
    twitter: null,
  };
}
