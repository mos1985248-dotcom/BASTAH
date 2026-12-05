// Only routes with an actual English implementation belong here.
export const englishPublicRoutes = ["/", "/marketplace", "/about", "/story", "/faq", "/terms", "/privacy", "/shipping-policy", "/returns-policy", "/payment-policy", "/pricing", "/blog", "/offers", "/cart", "/checkout", "/account", "/account/terms", "/login", "/register", "/reset-password", "/favorites", "/guest-order", "/support", "/support/track"] as const;
export function englishHref(pathname: string) {
  return (englishPublicRoutes.some(path => path === pathname) || /^\/(store|products|orders|blog)\/[^/]+$/.test(pathname)) ? (pathname === "/" ? "/en" : "/en" + pathname) : "/en";
}
export function arabicHref(pathname: string) {
  return pathname === "/en" ? "/" : pathname.startsWith("/en/") ? pathname.slice(3) : "/";
}
