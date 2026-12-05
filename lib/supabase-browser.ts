// lib/supabase-browser.ts
// عميل Supabase للمتصفح — يُستخدم فقط داخل "use client" components.
// مختلف عن lib/auth.ts (الذي يعمل على السيرفر فقط بكوكيز الطلب).

import { createBrowserClient } from "@supabase/ssr";

// The public shell must still render on protected previews without auth configuration.
// Keep getSupabaseBrowserClient strict for actions that actually require sign-in.
export function isBrowserAuthConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim());
}

export function getSupabaseBrowserClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
