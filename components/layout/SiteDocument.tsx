import "@/app/globals.css";
import { Amiri, Readex_Pro } from "next/font/google";
import "@fontsource/aref-ruqaa/400.css";
import "@fontsource/aref-ruqaa/700.css";
import { UserProvider } from "@/app/providers";
import PublicMobileNavigation from "@/components/layout/PublicMobileNavigation";
import CloudflareAnalytics from "@/components/layout/CloudflareAnalytics";

const readex = Readex_Pro({
  subsets: ["arabic", "latin"],
  // Readex Pro is variable: one font per script instead of five static weights.
  weight: "variable",
  display: "swap",
  variable: "--font-readex",
});

const amiri = Amiri({
  subsets: ["arabic", "latin"],
  weight: ["400", "700"],
  display: "swap",
  variable: "--font-amiri",
  preload: false,
});

export default function SiteDocument({ locale, children }: { locale: "ar" | "en"; children: React.ReactNode }) {
  return (
    <html lang={locale} dir={locale === "ar" ? "rtl" : "ltr"} className={`${readex.variable} ${amiri.variable}`}>
      <body>
        <UserProvider><PublicMobileNavigation>{children}</PublicMobileNavigation></UserProvider>
        <CloudflareAnalytics />
      </body>
    </html>
  );
}
