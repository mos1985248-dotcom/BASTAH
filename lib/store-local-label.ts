// Presentation only: local identity labels from the public city, not shipping or origin claims.
type LocalLabelSource = {
  id?: string | null;
  nameAr?: string | null;
  city?: string | null;
};

const groups = [
  { cities: ["الرياض", "رياض", "riyadh", "ar riyad"], label: "روح نجد" },
  { cities: ["جدة", "جده", "jeddah", "jedda"], label: "عبق جدة" },
  { cities: ["عسير", "أبها", "خميس مشيط", "أحد رفيدة", "محايل عسير", "asir", "aseer", "abha", "khamis mushait"], label: "روح عسير" },
  { cities: ["الدمام", "الشرقية", "المنطقة الشرقية", "الخبر", "الظهران", "القطيف", "الجبيل", "الأحساء", "dammam", "eastern province", "al khobar", "khobar", "dhahran", "jubail", "qatif", "al ahsa"], label: "نسيم الشرقية" },
  { cities: ["حائل", "حايل", "hail", "ha il"], label: "روح حائل" },
  { cities: ["الحدود الشمالية", "عرعر", "رفحاء", "طريف", "العويقيلة", "northern borders", "arar", "rafha", "turaif"], label: "روح الشمال" },
] as const;

const genericLabels = ["محلي ودافئ", "من بسطتنا", "من أهل الديرة"] as const;

function normalizeCity(value: string): string {
  return value.normalize("NFKC")
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

export function storeLocalLabel(store: LocalLabelSource): string {
  const city = normalizeCity(store.city ?? "");
  if (city) {
    const match = groups.find(group => group.cities.some(alias => normalizeCity(alias) === city));
    if (match) return match.label;
  }
  // Stable across re-renders, reloads and server/client rendering; prefer the ID.
  const seed = store.id?.trim() || store.nameAr?.trim() || "";
  let hash = 0;
  for (const char of seed) hash = (Math.imul(hash, 31) + (char.codePointAt(0) ?? 0)) >>> 0;
  return genericLabels[hash % genericLabels.length];
}
