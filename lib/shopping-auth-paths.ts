// Only exact audited handlers that independently authenticate and enforce ownership.
// The page shells contain no private data; their APIs still require authentication.
// Never bypass middleware auth for dashboard/admin or other private routes.
export function skipDuplicateShoppingAuth(path:string,method:string):boolean {
 if(method==="GET" && (path==="/cart"||path==="/checkout"||/^\/orders\/[a-zA-Z0-9_-]+$/.test(path)))return true;
 if(path==="/api/auth/me"||path==="/api/cart/counts"||path==="/api/checkout/item")return method==="GET";
 if(path==="/api/cart"||path==="/api/addresses"||path==="/api/wishlist"||path==="/api/cart/contact-consent")return method==="GET"||method==="POST"||path==="/api/cart"&&method==="DELETE";
 // Public guest quote already validates origin, input and rate limits; no user session needed.
 if(path==="/api/guest-checkout/quote")return method==="POST";
 if(path==="/api/checkout"||path==="/api/checkout/preview")return method==="POST";
 if(/^\/api\/orders\/[a-zA-Z0-9_-]+$/.test(path))return method==="GET";
 if(/^\/api\/orders\/[a-zA-Z0-9_-]+\/verify-payment$/.test(path))return method==="POST";
 return false;
}
