import type { ReactNode } from "react";

// Give the storefront segment its own English not-found boundary. Without a
// layout here, an early server-side notFound() can use the Arabic root fallback.
export default function EnglishStoreLayout({ children }: { children: ReactNode }) {
  return children;
}
