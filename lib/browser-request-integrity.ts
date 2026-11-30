// Browser mutation protection. Origin is the actual request URL origin, never
// an arbitrary value provided by a query/body. Signed service callbacks without
// browser credentials/metadata still rely on their existing route verification.
const READ_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);
export function allowsApiRequest(method: string, pathname: string, origin: string, headers: Pick<Headers, "get" | "has">): boolean {
  if (!pathname.startsWith("/api/") || READ_METHODS.has(method.toUpperCase())) return true;
  const source = headers.get("origin");
  const fetchSite = headers.get("sec-fetch-site");
  // Same-site sibling domains are not necessarily trusted.
  if (fetchSite === "cross-site" || fetchSite === "same-site") return false;
  if (source !== null) return source === origin;
  if (fetchSite === "same-origin") return true;
  const referer = headers.get("referer");
  if (referer) {
    try { return new URL(referer).origin === origin; } catch { return false; }
  }
  // No browser-origin evidence: do not accept ambient cookie credentials.
  // Cookie-free integrations (including Moyasar, cron and signed SMS hooks)
  // continue to be authenticated by the individual handler.
  return !headers.has("cookie");
}
