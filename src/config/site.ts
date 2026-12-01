// Public commercial wording only. Prices and entitlements remain database-backed.
// Do not use this copy constant to calculate or override checkout charges.
export const SHIPPING_COMMISSION_SAR = 3;
// Increment when published terms or privacy policy requires renewed acceptance.
export const TERMS_VERSION = "2026-12-01";
export const SHIPPING_FEE_COPY = `اشتراك شهري ثابت، مع عمولة ${SHIPPING_COMMISSION_SAR} ريال لكل شحنة عبر شركات الشحن الخارجية، بخلاف تكلفة الشحن.`;

// Presentation only: keep slugs and stored category identifiers unchanged.
export function publicCategoryName(slug: string, name: string): string {
  return slug === "home-decor" && name.trim() === "أزياء وديكور منزلي" ? "ديكور منزلي" : name;
}
