export const PLATFORM_BRAND_NAME = "بسطة مارت";

// Presentation only, for platform-owned copy (plans and editorial articles).
// Do not apply this to merchant names, product names, identifiers or stored records.
export function formatPlatformCopy(text: string): string {
  return text.replaceAll("فريق تصميم", "خدمات تصميم").replace(/(^|[^\p{L}\p{N}_])(بسطة(?:\s+مارت)?)(?![\p{L}\p{N}_])/gu, (_match, prefix: string, word: string) =>
    prefix + (word === "بسطة" ? PLATFORM_BRAND_NAME : word)
  );
}

export function platformAuthorName(name: string | null | undefined, locale: "ar" | "en" = "ar"): string {
  if (!name?.trim() || ["فريق بسطة", "فريق بسطة مارت", "Bastah Mart Team"].includes(name.trim())) {
    return locale === "ar" ? PLATFORM_BRAND_NAME : "Bastah Mart";
  }
  return name;
}
