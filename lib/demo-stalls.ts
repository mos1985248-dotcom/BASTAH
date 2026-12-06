/** Exact public slugs of the platform's verified demonstration stalls. Do not infer
 * demo status from a seller's name, city, membership or editable description. */
const demoStalls = new Set(["متجر-نكهة-البيت-vnlhm", "تمور-القصيم-6iy7y", "متجر-جنى-d9lg1", "فن-القهوة-9kirg"]);

export function isDemoStall(slug: string | null | undefined, isDemo?: boolean | null) {
  return isDemo === true || (isDemo == null && typeof slug === "string" && demoStalls.has(slug));
}

export const DEMO_STALL_NOTICE_AR = "هذه بسطة تجريبية للتوضيح، والشراء منها غير متاح.";
export const DEMO_STALL_NOTICE_EN = "This stall is for demonstration only. Purchases are not available.";
