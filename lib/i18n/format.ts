export type PublicLocale = "ar" | "en";

export function formatNumber(value: number, locale: PublicLocale = "ar", options: Intl.NumberFormatOptions = {}): string {
  return new Intl.NumberFormat(locale === "ar" ? "ar-SA" : "en-GB", {
    maximumFractionDigits: 20, ...options, numberingSystem: locale === "ar" ? "arab" : "latn",
  }).format(value);
}

const nouns = {
  stall: { one: "بسطة واحدة", two: "بسطتان", few: "بسطات", many: "بسطة", other: "بسطة", zero: "لا توجد بسطات", en: "stall" },
  review: { one: "مراجعة واحدة", two: "مراجعتان", few: "مراجعات", many: "مراجعة", other: "مراجعة", zero: "لا توجد مراجعات", en: "review" },
  year: { one: "سنة واحدة", two: "سنتان", few: "سنوات", many: "سنة", other: "سنة", zero: "٠ سنة", en: "year" },
  product: { one: "منتج واحد", two: "منتجان", few: "منتجات", many: "منتجًا", other: "منتج", zero: "لا توجد منتجات", en: "product" },
  order: { one: "طلب واحد", two: "طلبان", few: "طلبات", many: "طلبًا", other: "طلب", zero: "لا توجد طلبات", en: "order" },
  message: { one: "رسالة واحدة", two: "رسالتان", few: "رسائل", many: "رسالة", other: "رسالة", zero: "لا توجد رسائل", en: "message" },
  image: { one: "صورة واحدة", two: "صورتان", few: "صور", many: "صورة", other: "صورة", zero: "لا توجد صور", en: "image" },
  riyal: { one: "ريال واحد", two: "ريالان", few: "ريالات", many: "ريالًا", other: "ريال", zero: "٠ ريال", en: "riyal" },
} as const;

export function formatCount(value: number, noun: keyof typeof nouns, locale: PublicLocale = "ar"): string {
  const words = nouns[noun];
  const number = formatNumber(value, locale);
  if (locale === "en") return `${number} ${words.en}${value === 1 ? "" : "s"}`;
  const rule = new Intl.PluralRules("ar").select(value);
  if (value === 0) return words.zero;
  if (value === 1) return words.one;
  if (value === 2) return words.two;
  return `${number} ${words[rule === "few" || rule === "many" ? rule : "other"]}`;
}

export function shippingFeeCopy(fee: number, locale: PublicLocale): string {
  return locale === "ar"
    ? `اشتراك شهري حسب الباقة، مع رسوم خدمة قدرها ${formatCount(fee, "riyal", "ar")} لكل شحنة عبر شركات الشحن، بخلاف تكلفة الشحن.`
    : `Monthly subscription according to your plan, plus a shipping fee of SAR ${formatNumber(fee, "en")} per shipment through shipping companies, excluding delivery costs.`;
}
