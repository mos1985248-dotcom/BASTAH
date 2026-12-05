type StoreBio = { slug: string; shortDesc?: string | null };

const reviewed: Record<string, { source: string; english: string }> = {
  "تمور-القصيم-6iy7y": {
    source: "بسطة تجريبية · تمور ومذاقات النخلة",
    english: "Dates and flavours of the date palm.",
  },
  "فن-القهوة-9kirg": {
    source: "بسطة تجريبية · القهوة وأدوات الضيافة",
    english: "Coffee and pieces for serving guests.",
  },
  "متجر-نكهة-البيت-vnlhm": {
    source: "بسطة تجريبية · مخبوزات ساعة الشاي",
    english: "Baked treats for teatime.",
  },
  "متجر-جنى-d9lg1": {
    source: "بسطة تجريبية · منسوجات وسلال للبيت",
    english: "Textiles and baskets for the home.",
  },
};

export function englishStallDescription(localized?: string | null, original?: string | null) {
  for (const candidate of [localized, original]) {
    const text = candidate?.trim();
    if (text && /\p{Script=Latin}/u.test(text) && !/\p{Script=Arabic}/u.test(text)) return text;
  }
  return null;
}

/** Exact source match only: never use a stale translation after a seller edits the bio.
 * The existing Demo stall badge carries the demo label, so the bio need not repeat it.
 */
export function reviewedEnglishStallBio(store: StoreBio) {
  if (!Object.hasOwn(reviewed, store.slug)) return null;
  const entry = reviewed[store.slug];
  return store.shortDesc?.trim().replace(/\s+/g, " ") === entry.source ? entry.english : null;
}
