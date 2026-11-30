"use client";

import { useEffect, useState } from "react";
import Script from "next/script";

// This site token is public by design: Cloudflare's browser beacon needs it.
// Restrict measurements to the live domain, excluding previews and localhost.
const SITE_HOST = "bastah-three.vercel.app";
const SITE_TOKEN = "3ba7affcf21c4df395860a7ee1fd0bef";

export default function CloudflareAnalytics() {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    setEnabled(window.location.hostname === SITE_HOST);
  }, []);
  if (!enabled) return null;
  return (
    <Script
      id="cloudflare-web-analytics"
      type="module"
      src="https://static.cloudflareinsights.com/beacon.min.js"
      data-cf-beacon={JSON.stringify({ token: SITE_TOKEN })}
      strategy="afterInteractive"
    />
  );
}
