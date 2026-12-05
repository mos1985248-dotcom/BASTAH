/** Exact public slugs of the platform's verified demonstration stalls. Do not infer
 * demo status from a seller's name, city, membership or editable description. */
const demoStalls = new Set(["متجر-نكهة-البيت-vnlhm", "تمور-القصيم-6iy7y", "متجر-جنى-d9lg1", "فن-القهوة-9kirg"]);

export function isDemoStall(slug: string | null | undefined) {
  return typeof slug === "string" && demoStalls.has(slug);
}
