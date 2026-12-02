// app/api/auth/reset-password/route.ts
// يُرسل بريد استعادة كلمة المرور عبر Supabase Auth.
// يُوجَّه المستخدم لـ /reset-password#access_token=... بعد الضغط على الرابط.

import { NextRequest, NextResponse } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { z } from "zod";
import { authRateLimit, checkCriticalRateLimit } from "@/lib/rate-limit";
import { createHash } from "node:crypto";

const schema = z.object({
  email: z.string().trim().max(254).email("بريد إلكتروني غير صحيح").toLowerCase(),
  locale:z.enum(["ar","en"]).optional(),
});

export async function POST(req: NextRequest) {
  // Rate limiting صارم على مسار استعادة كلمة المرور (5/دقيقة per IP)
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  const { allowed, unavailable } = await checkCriticalRateLimit(authRateLimit, `reset:${ip}`);
  if (!allowed) {
    return NextResponse.json(
      { error: "طلبات كثيرة جداً، حاول مجدداً بعد دقيقة" },
      { status: unavailable ? 503 : 429 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "بريد إلكتروني غير صحيح" }, { status: 400 });
  }

  // Same limit for each normalized address, whether an account exists or not.
  const accountKey = createHash("sha256").update(parsed.data.email).digest("hex");
  const accountLimit = await checkCriticalRateLimit(authRateLimit, `reset:account:${accountKey}`);
  if (!accountLimit.allowed) return NextResponse.json({ error: "تعذّر إرسال طلب جديد الآن، حاول لاحقًا." }, { status: accountLimit.unavailable ? 503 : 429 });

  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // Route Handler — يعمل بلا مشاكل عادةً؛ يُتجاهل بأمان لو حدث
          }
        },
      },
    }
  );

  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${process.env.NEXT_PUBLIC_APP_URL}${parsed.data.locale==="en"?"/en":""}/reset-password`,
  });

  // عمداً لا نكشف إن كان الإيميل مسجّلاً أم لا (أمان: user enumeration prevention)
  if (error) {
    console.warn("[reset-password-request] provider rejected request");
  }

  return NextResponse.json({
    message: "لو بريدك مسجّل لدينا، ستصلك رسالة خلال دقائق",
  });
}