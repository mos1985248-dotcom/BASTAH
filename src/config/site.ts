import { shippingFeeCopy } from "../../lib/i18n/format";

// Public commercial wording only. Prices and entitlements remain database-backed.
// Do not use this copy constant to calculate or override checkout charges.
export const SHIPPING_COMMISSION_SAR = 3;
// Increment when published terms or privacy policy requires renewed acceptance.
export const TERMS_VERSION = "2026-12-01";
export const SHIPPING_FEE_COPY = shippingFeeCopy(SHIPPING_COMMISSION_SAR, "ar");
export const SHIPPING_FEE_COPY_EN = shippingFeeCopy(SHIPPING_COMMISSION_SAR, "en");

// Presentation only: keep slugs and stored category identifiers unchanged.
export function publicCategoryName(slug: string, name: string): string {
  return slug === "home-decor" && name.trim() === "أزياء وديكور منزلي" ? "ديكور منزلي" : name;
}

const DEFAULT_SITE_ORIGIN = "https://bastah-three.vercel.app";

export function resolveSiteOrigin(...candidates: (string | undefined)[]): string {
  for (const candidate of candidates) {
    if (!candidate) continue;
    try {
      const url = new URL(candidate.trim());
      const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
      if ((url.protocol === "https:" || (local && url.protocol === "http:")) && !url.username && !url.password && url.pathname === "/" && !url.search && !url.hash) return url.origin;
    } catch { /* use next configured origin */ }
  }
  return DEFAULT_SITE_ORIGIN;
}

export const SITE_URL = resolveSiteOrigin(process.env.NEXT_PUBLIC_SITE_URL, process.env.NEXT_PUBLIC_APP_URL);
export const HOME_SHARE_IMAGE = "/images/bastah-share.jpg";

export function absoluteShareImage(value?: string | null, origin = SITE_URL): string {
  const fallback = new URL(HOME_SHARE_IMAGE, origin).href;
  if (!value || value.length > 4096 || /[\\\x00-\x20\x7f]/.test(value)) return fallback;
  try {
    const url = value.startsWith("/") && !value.startsWith("//") ? new URL(value, origin) : new URL(value);
    if ((url.protocol === "https:" || (url.origin === origin && url.protocol === "http:")) && !url.username && !url.password) return url.href;
  } catch { /* missing or invalid media */ }
  return fallback;
}
