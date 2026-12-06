// app/not-found.tsx — صفحة 404 بهوية المنصة (بدل صفحة Next الخام)
import { headers } from "next/headers";
import EnglishShopNotFound from "@/app/en/store/not-found";
import englishDesign from "@/app/en/english.module.css";
import { uiVars } from "@/components/ui/vars";
import SiteShell from "@/components/layout/SiteShell";
import { t } from "@/theme";

export default async function NotFound() {
  // Next occasionally chooses the root fallback for an early storefront 404.
  // The middleware derives this display locale from the URL, not the visitor.
  if ((await headers()).get("x-bastah-store-locale") === "en") {
    return <main lang="en" dir="ltr" className={englishDesign.shell} style={uiVars}><EnglishShopNotFound /></main>;
  }

  return (
    <SiteShell>
      <div style={{ maxWidth: 480, margin: "0 auto", textAlign: "center", padding: `${t.spacing["16"]} ${t.spacing["4"]}` }}>
        <p style={{ margin: 0, fontSize: 56, fontWeight: t.typography.fontWeight.bold, color: t.colors.gold[600] }}>404</p>
        <h1 style={{ margin: `${t.spacing["2"]} 0`, fontSize: t.typography.fontSize.xl, color: t.colors.primary[800] }}>الصفحة غير موجودة</h1>
        <p style={{ margin: `0 0 ${t.spacing["5"]}`, fontSize: t.typography.fontSize.sm, color: t.colors.text.mid }}>
          ربما تغيّر الرابط أو لم تعد الصفحة متاحة. تصفّحي الأسر المنتجة من الرئيسية.
        </p>
        <a href="/" style={{ display: "inline-block", padding: "12px 28px", background: t.colors.primary[800], color: t.colors.white, borderRadius: t.radius.full, textDecoration: "none", fontWeight: t.typography.fontWeight.bold }}>
          العودة للرئيسية
        </a>
      </div>
    </SiteShell>
  );
}
