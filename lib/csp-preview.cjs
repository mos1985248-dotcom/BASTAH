// Observation only. No reporting URL: browser diagnostics stay in the user's browser.
const REPORT_BRANCH = "security/csp-report-only-20261203";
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

function previewCspHeaders(env = process.env) {
  let host;
  if (
    env.VERCEL === "1" &&
    env.VERCEL_ENV === "preview" &&
    env.VERCEL_GIT_COMMIT_REF === REPORT_BRANCH &&
    /^bastah-[a-z0-9]+-mos1985248-dotcom\.vercel\.app$/.test(env.VERCEL_URL ?? "")
  ) {
    // Scope to the unique deployment host, never an alias or merchant domain.
    host = env.VERCEL_URL.replaceAll(".", "\\.");
  } else if (!env.VERCEL && !env.VERCEL_ENV && env.BASTAH_LOCAL_CSP_REPORT_ONLY === "1") {
    host = "(?:localhost|127\\.0\\.0\\.1)";
  }
  return host ? [{
    source: "/:path*",
    has: [{ type: "host", value: host }],
    headers: [{ key: "Content-Security-Policy-Report-Only", value: REPORT_ONLY }],
  }] : [];
}

module.exports = { previewCspHeaders };
