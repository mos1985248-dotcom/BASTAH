const { providerStageHost } = require("./provider-stage-meta.cjs");

// Observation only. No reporting URL: browser diagnostics stay in the user's browser.
const REPORT_BRANCH = "security/csp-report-only-20261203";
const PILOT_BRANCH = "security/csp-nonce-pilot-20261203";
const PILOT_PATH = "(?:en/)?(?:register|login|checkout|cart|guest-order|products/[^/]+)";
const PILOT_DOCUMENT = new RegExp(`^/${PILOT_PATH}/?$`);
const REPORT_ONLY = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "script-src 'self' https://static.cloudflareinsights.com",
  "style-src 'self' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob: https:",
  "media-src 'self' blob: https:",
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://api.mapbox.com https://events.mapbox.com https://*.tiles.mapbox.com https://cloudflareinsights.com",
  "worker-src 'self' blob:",
  "frame-src 'self' https://www.youtube-nocookie.com https://www.youtube.com https://player.vimeo.com",
  "form-action 'self'",
].join("; ");

function vercelPreviewHost(env, branch) {
  return env.VERCEL === "1" && env.VERCEL_ENV === "preview" && env.VERCEL_GIT_COMMIT_REF === branch &&
    /^bastah-[a-z0-9]+-mos1985248-dotcom\.vercel\.app$/.test(env.VERCEL_URL ?? "")
    ? env.VERCEL_URL : null;
}

function localEnforcement(env) {
  return !env.VERCEL && !env.VERCEL_ENV && env.BASTAH_LOCAL_CSP_ENFORCE === "1";
}

function cspPilotEnabled(env = process.env) {
  return Boolean(vercelPreviewHost(env, PILOT_BRANCH) || providerStageHost(env) || localEnforcement(env));
}

function previewCspHeaders(env = process.env) {
  let host;
  const vercelHost = vercelPreviewHost(env, REPORT_BRANCH) || vercelPreviewHost(env, PILOT_BRANCH) || providerStageHost(env);
  if (vercelHost) {
    // Scope to the exact unique deployment host, never an alias or merchant domain.
    host = vercelHost.replaceAll(".", "\\.");
  } else if (!env.VERCEL && !env.VERCEL_ENV && (env.BASTAH_LOCAL_CSP_REPORT_ONLY === "1" || localEnforcement(env))) {
    host = "(?:localhost|127\\.0\\.0\\.1)";
  }
  return host ? [{
    // Do not send the older report-only script/style policy on stricter pilot documents.
    source: cspPilotEnabled(env) ? `/((?!${PILOT_PATH}/?$).*)` : "/:path*",
    has: [{ type: "host", value: host }],
    headers: [{ key: "Content-Security-Policy-Report-Only", value: REPORT_ONLY }],
  }] : [];
}

function shouldUsePilotCsp({ host, pathname, method, isFlight, isPrefetch }, env = process.env) {
  if (method !== "GET" || isFlight || isPrefetch || !PILOT_DOCUMENT.test(pathname)) return false;
  const previewHost = vercelPreviewHost(env, PILOT_BRANCH) || providerStageHost(env);
  if (previewHost) return host === previewHost;
  return localEnforcement(env) && /^(?:localhost|127\.0\.0\.1)(?::[0-9]{1,5})?$/.test(host);
}

function createPilotCsp(env = process.env) {
  const nonce = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(18))));
  // 'unsafe-inline' remains limited to styles for now; no general inline script allowance.
  // The dev-only eval concession never applies to a deployed preview or local production build.
  const devEval = localEnforcement(env) && env.NODE_ENV === "development" ? " 'unsafe-eval'" : "";
  const value = REPORT_ONLY
    .replace("script-src 'self'", `script-src 'self' 'nonce-${nonce}'${devEval}`)
    .replace("style-src 'self'", "style-src 'self' 'unsafe-inline'");
  return { nonce, value };
}

module.exports = { previewCspHeaders, cspPilotEnabled, shouldUsePilotCsp, createPilotCsp };
