export const PRODUCT_DESCRIPTION_LIMIT = 160;

// The API must respect the same UTF-16 length limit used by product validation.
export function normalizeProductDescription(raw: string): string | null {
  const text = raw.trim().replace(/^["«“]+|["»”]+$/g, "").replace(/\s+/g, " ").trim();
  if (!text || !/[\u0600-\u06ff]/.test(text) || /\[محتوى محجوب\]|https?:\/\/|[<>]|\x60|\*\*/i.test(text)) return null;
  if (text.length <= PRODUCT_DESCRIPTION_LIMIT) return text;
  const slice = text.slice(0, PRODUCT_DESCRIPTION_LIMIT - 1);
  const end = slice.lastIndexOf(" ");
  return end > 40 ? slice.slice(0, end).trimEnd() + "…" : null;
}
