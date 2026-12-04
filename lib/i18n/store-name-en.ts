// Exact, editorial translations for the currently listed stall names. A name
// entered and saved by the merchant always wins; never generate on public reads.
const literalNames: Readonly<Record<string, string>> = Object.freeze({
  "نكهة البيت": "Flavor of Home",
  "تمور القصيم": "Al Qassim Dates",
  "متجر جنى": "Jana Stall",
  "فن القهوة": "The Art of Coffee",
});

const arabicScript = /\p{Script=Arabic}/u;
const latinLetter = /\p{Script=Latin}/u;
const allowedNameCharacters = /^[\p{Script=Latin}\p{M}\p{N} &’'.,!()_·-]+$/u;

function normalizeArabicName(value: string): string {
  return value.normalize("NFC").replace(/[\u0640\u064B-\u065F\u0670]/g, "").trim().replace(/\s+/g, " ");
}

export function isEnglishStoreName(value: string): boolean {
  const name = value.trim();
  return name.length >= 2 && name.length <= 100 &&
    latinLetter.test(name) && !arabicScript.test(name) && allowedNameCharacters.test(name);
}

export function literalStoreName(nameAr: string): string | null {
  const key = normalizeArabicName(nameAr);
  return Object.hasOwn(literalNames, key) ? literalNames[key] : isEnglishStoreName(key) ? key : null;
}

// English search can find editorial fallbacks without writing merchant records.
export function literalStoreNameMatches(query: string): string[] {
  const search = query.trim().toLowerCase();
  return search ? Object.entries(literalNames)
    .filter(([arabic, name]) => name.toLowerCase().includes(search) ||
      (arabic === "متجر جنى" && "jana shop".includes(search)))
    .map(([arabic]) => arabic) : [];
}

type StoreName = { nameAr: string; nameEn?: string | null };

export function displayStoreName(store: StoreName): string {
  return store.nameEn?.trim() || literalStoreName(store.nameAr) || store.nameAr;
}

export function displayStoreNameLanguage(store: StoreName): "ar" | "en" {
  return arabicScript.test(displayStoreName(store)) ? "ar" : "en";
}
