const commit = process.env.VERCEL_GIT_COMMIT_SHA;
const buildSha = typeof commit === "string" && /^[a-f0-9]{40}$/i.test(commit)
  ? commit.slice(0, 7).toLowerCase()
  : null;

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // These display settings are public and are inlined in the client build.
  env: {
    IMAGE_GENERATION_ENABLED: process.env.IMAGE_GENERATION_ENABLED?.trim().toLowerCase() === "true" ? "true" : "false",
    NEXT_PUBLIC_LAUNCH_CITY: process.env.LAUNCH_CITY ?? process.env.NEXT_PUBLIC_LAUNCH_CITY ?? "",
    NEXT_PUBLIC_COVERAGE_TEXT_AR: process.env.COVERAGE_TEXT_AR ?? process.env.NEXT_PUBLIC_COVERAGE_TEXT_AR ?? "",
    NEXT_PUBLIC_COVERAGE_TEXT_EN: process.env.COVERAGE_TEXT_EN ?? process.env.NEXT_PUBLIC_COVERAGE_TEXT_EN ?? "",
    NEXT_PUBLIC_DIGITS_AR: process.env.DIGITS_AR ?? process.env.NEXT_PUBLIC_DIGITS_AR ?? "latin",
  },
  outputFileTracingIncludes: {
    "/api/ai/**/*": ["./public/fonts/IBMPlexSansArabic-Bold.ttf"],
    "/api/admin/munira/images/**/*": ["./public/fonts/IBMPlexSansArabic-Bold.ttf"],
    "/api/share-image/**/*": ["./public/demo-stalls/**/*", "./public/images/blog/**/*"],
  },

  images: {
    deviceSizes: [384, 480, 640, 750, 828, 1080],
    imageSizes: [16, 32, 48, 64, 96, 128, 256],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.supabase.co",
      },
    ],
    formats: ["image/avif", "image/webp"],
  },

  // ⚠️ أمني: لم تكن هناك أي security headers مضبوطة سابقاً — الموقع كان
  // مكشوفاً لهجوم clickjacking (تضمينه بـ<iframe> مخفي بموقع خبيث لخداع
  // المستخدم يضغط أزرار حقيقية)، بالذات خطير على صفحات الدفع/checkout.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          ...(buildSha ? [{ key: "x-build-sha", value: buildSha }] : []),
          // يمنع تضمين الموقع بـ<iframe> من أي مصدر — يقفل clickjacking
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: "object-src 'none'; base-uri 'self'; frame-ancestors 'none'" },
          // يمنع المتصفح من تخمين نوع الملف (MIME sniffing)
          { key: "X-Content-Type-Options", value: "nosniff" },
          // يفرض HTTPS لمدة سنة على كل الزيارات القادمة (بعد أول زيارة آمنة)
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
          // يقلّل تسريب الـURL الكامل لمواقع خارجية عبر Referer
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // يمنع الوصول لكاميرا/مايكروفون/موقع من الصفحة (غير مستخدَمة حالياً)
          // ⚠️ geolocation=(self) — كانت geolocation=() (ممنوعة كلياً) من
          // المراجعة الأمنية الأولى، قبل ما تُبنى ميزة "موقع المتجر"
          // (القسم ١) اللي تحتاج navigator.geolocation فعلياً من صفحة
          // لوحة التاجر. camera/microphone تبقى ممنوعة (لسه غير مستخدَمتين).
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self)" },
        ],
      },
    ];
  },

  // ملاحظة: منطق توجيه الدومينات المخصصة لكل متجر (custom domain routing)
  // ومنطق next-intl للترجمة ثنائية اللغة يُضافان في middleware.ts في مرحلة
  // لاحقة بعد استقرار Auth/Store/Products — لا حاجة لهما الآن.
};

module.exports = nextConfig;