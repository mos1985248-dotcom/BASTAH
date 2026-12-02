// Display-only label derived from public store classification; never modifies a store or its bio.
type BioLabelSource = {
  categories?: readonly { category: { slug: string; nameAr: string } }[];
  sections?: readonly { name: string }[];
  publicInfo?: { storyTags?: readonly string[] } | null;
};

const fallback = "من بسطتنا";
const labels: Record<string, string> = {
  dates: "خيرات الديرة",
  honey: "خيرات الديرة",
  "oud-perfumes": "عطور وبخور",
  "abayas-accessories": "أزياء وإكسسوارات",
  "home-decor": "لمسات للبيت",
  "natural-products": "منتجات طبيعية",
  kitchen: "المطبخ والمنزل",
  bakery: "مخبوزات وحلويات",
  sweets: "مخبوزات وحلويات",
  "baked-goods": "مخبوزات وحلويات",
  handmade: "شغل بيت",
  crafts: "حرف يدوية",
};

const rules: ReadonlyArray<readonly [RegExp, string]> = [
  [/(?:^|\s)(?:ال)?(?:مخبوزات|معجنات|حلويات|كيك|كعك|معمول|كوكيز|خبز)(?:\s|$)/u, "مخبوزات وحلويات"],
  [/(?:^|\s)(?:ال)?(?:تمور|تمر|عسل|نحل)(?:\s|$)/u, "خيرات الديرة"],
  [/(?:^|\s)(?:ال)?(?:عطور|عطر|بخور|عود)(?:\s|$)/u, "عطور وبخور"],
  [/(?:^|\s)(?:ال)?(?:ازياء|عبايات|اكسسوارات|ملابس)(?:\s|$)/u, "أزياء وإكسسوارات"],
  [/(?:^|\s)(?:ال)?(?:ديكور|زينة منزلية)(?:\s|$)/u, "لمسات للبيت"],
  [/(?:^|\s)(?:منتجات طبيعية|عناية طبيعية)(?:\s|$)/u, "منتجات طبيعية"],
  [/(?:^|\s)(?:شغل بيت|شغل يدوي|صناعة منزلية|صنع منزلي|منتجات منزلية الصنع)(?:\s|$)/u, "شغل بيت"],
  [/(?:^|\s)(?:حرف يدوية|حرف تراثية|مشغولات يدوية|تطريز|كروشيه)(?:\s|$)/u, "حرف يدوية"],
  [/(?:^|\s)(?:ادوات مطبخ|ادوات منزلية|مطبخ وادوات منزلية)(?:\s|$)/u, "المطبخ والمنزل"],
];
function normalize(value: string) {
  return value.normalize("NFKC").replace(/[\u064B-\u065F\u0670\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}
function matchText(value: string) {
  const text = normalize(value);
  return rules.filter(([pattern]) => pattern.test(text)).map(([, label]) => label);
}
export function storeBioLabel(store: BioLabelSource): string {
  const categories = store.categories ?? [];
  const categoryLabels = new Set(categories.flatMap(({ category }) => {
    const known = labels[category.slug];
    return known ? [known] : matchText(category.nameAr);
  }));
  if (categoryLabels.size > 1) return fallback;
  if (categoryLabels.size === 1) {
    const categoryLabel = [...categoryLabels][0];
    // The kitchen category includes both utensils and food; only a clear merchant
    // section/tag can narrow it to bakery or sweets.
    if (categoryLabel !== "المطبخ والمنزل") return categoryLabel;
    const specific = new Set([...(store.sections ?? []).map(s => s.name), ...(store.publicInfo?.storyTags ?? [])].flatMap(matchText));
    return specific.size === 1 && specific.has("مخبوزات وحلويات") ? "مخبوزات وحلويات" : categoryLabel;
  }
  const specialization = new Set([...(store.sections ?? []).map(s => s.name), ...(store.publicInfo?.storyTags ?? [])].flatMap(matchText));
  return specialization.size === 1 ? [...specialization][0] : fallback;
}
