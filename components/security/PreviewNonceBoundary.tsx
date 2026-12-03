import { connection } from "next/server";
import { cspPilotEnabled } from "@/lib/csp-preview.cjs";

// Next reads the per-request nonce while rendering HTML. Leave unrelated pages
// and production caching unchanged; only force request-time rendering in the pilot.
export default async function PreviewNonceBoundary({ children }: { children: React.ReactNode }) {
  if (cspPilotEnabled()) await connection();
  return children;
}
