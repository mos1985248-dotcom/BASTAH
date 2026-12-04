// Next App Router can retain percent encoding on a dynamic route param in the
// Server Component, while the public API resolves the decoded DB key. Decode
// once and keep it one path segment; never turn malformed input into a lookup.
export function storeRouteSlug(param: string): string | null {
  let slug: string;
  try {
    slug = decodeURIComponent(param);
  } catch {
    return null;
  }

  return /^[\p{L}\p{M}\p{N}_-]{1,120}$/u.test(slug) ? slug : null;
}
