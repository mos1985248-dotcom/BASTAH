import { formatNumber } from "@/lib/format-number";

// Public commercial wording only. Prices and entitlements remain database-backed.
// Do not use this copy constant to calculate or override checkout charges.
export const SHIPPING_COMMISSION_SAR = 3;
// Increment when published terms or privacy policy requires renewed acceptance.
export const TERMS_VERSION = "2026-12-01";
export const SHIPPING_FEE_COPY = `اشتراك شهري ثابت، مع رسوم خدمة ${formatNumber(SHIPPING_COMMISSION_SAR, "ar")} ريال لكل شحنة عبر شركات الشحن، بخلاف تكلفة الشحن.`;

// Presentation only: keep slugs and stored category identifiers unchanged.
export function publicCategoryName(slug: string, name: string): string {
  return slug === "home-decor" && name.trim() === "أزياء وديكور منزلي" ? "ديكور منزلي" : name;
}

const LOCAL_SITE_ORIGIN = "http://localhost:3000";

export function resolveSiteOrigin(...candidates: (string | undefined)[]): string {
  for (const candidate of candidates) {
    if (!candidate) continue;
    try {
      const url = new URL(candidate.trim());
      const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
      if ((url.protocol === "https:" || (local && url.protocol === "http:")) && !url.username && !url.password && url.pathname === "/" && !url.search && !url.hash) return url.origin;
    } catch { /* use next configured origin */ }
  }
  return LOCAL_SITE_ORIGIN;
}

type MetadataOriginOptions = {
  siteUrl?: string;
  appUrl?: string;
  vercelEnv?: string;
  vercelUrl?: string;
  vercelProductionUrl?: string;
  onVercel?: boolean;
};

function isPublicHttps(value: string | undefined): boolean {
  if (!value) return false;
  try {
    const { hostname: host, protocol } = new URL(value.trim());
    return protocol === "https:" &&
      host.includes(".") && !/^(?:localhost(?:[.]|$)|127[.])/i.test(host) && !host.endsWith(".localhost");
  } catch { return false; }
}

export function resolveMetadataOrigins({ siteUrl, appUrl, vercelEnv, vercelUrl, vercelProductionUrl, onVercel }: MetadataOriginOptions) {
  const deployed = Boolean(onVercel || vercelEnv || vercelUrl || vercelProductionUrl);
  // Vercel provides a stable production domain on all deployment types. Never
  // fall back to VERCEL_URL for canonical links: that can be a preview host.
  const productionHost = vercelProductionUrl?.trim();
  const productionOrigin = productionHost && /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(productionHost)
    ? `https://${productionHost.toLowerCase()}`
    : undefined;
  const canonical = resolveSiteOrigin(...[siteUrl, productionOrigin, appUrl].filter(value => !deployed || isPublicHttps(value)));
  // The image route may not exist on Production until Preview is promoted.
  // Only accept the exact deployment domain supplied by Vercel, never the Host header.
  const previewHost = vercelUrl?.trim();
  const images = vercelEnv === "preview" && previewHost && /^[a-z0-9-]+[.]vercel[.]app$/i.test(previewHost)
    ? `https://${previewHost.toLowerCase()}`
    : canonical;
  return { canonical, images };
}

export const SHARE_ORIGINS = resolveMetadataOrigins({
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL,
  appUrl: process.env.NEXT_PUBLIC_APP_URL,
  vercelEnv: process.env.VERCEL_ENV,
  vercelUrl: process.env.VERCEL_URL,
  vercelProductionUrl: process.env.VERCEL_PROJECT_PRODUCTION_URL,
  onVercel: process.env.VERCEL === "1",
});

export const SITE_URL = SHARE_ORIGINS.canonical;
export const HAS_PUBLIC_SITE_ORIGIN = isPublicHttps(SITE_URL);
export const SITE_INDEXING_ENABLED = HAS_PUBLIC_SITE_ORIGIN &&
  (!process.env.VERCEL_ENV || process.env.VERCEL_ENV === "production");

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
