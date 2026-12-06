export type ArabicDigits = "latin" | "arab";

export function formatNumber(
  value: number,
  locale: "ar" | "en",
  options?: Intl.NumberFormatOptions,
  arabicDigits: ArabicDigits = process.env.NEXT_PUBLIC_DIGITS_AR === "arab" ? "arab" : "latin",
) {
  const numberingSystem = locale === "ar" && arabicDigits === "arab" ? "arab" : "latn";
  return new Intl.NumberFormat(locale === "ar" ? "ar-SA" : "en-GB", { ...options, numberingSystem }).format(value);
}
