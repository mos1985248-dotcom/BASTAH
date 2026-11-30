// Numeric diagnostics only; never log financial data, identity, tokens or store identifiers.
export function dashboardReadHeaders(route: string, started: number, authenticated: number) {
  const authMs = Math.max(0, authenticated - started);
  const readMs = Math.max(0, performance.now() - authenticated);
  if (authMs + readMs >= 1500) console.warn("[dashboard-slow-read]", { route, authMs: Math.round(authMs), readMs: Math.round(readMs) });
  return {
    "Cache-Control": "private, no-store",
    "Server-Timing": `auth;dur=${authMs.toFixed(1)}, data;dur=${readMs.toFixed(1)}`,
  };
}
