// app/api/auth/sms-hook/route.ts
// Supabase "Send SMS Hook": عند طلب رمز دخول بالجوال يستدعي Supabase هذا المسار بدل مزوّده المدمج،
// فنرسل الرمز عبر مزوّد سعودي (lib/sms). الحماية: توقيع Standard Webhooks (SEND_SMS_HOOK_SECRET)
// + أرقام جوال سعودية فقط + حد لكل رقم (5/دقيقة). مستثنى من حد الـIP العام بـmiddleware.ts عمداً.
// فشل الإرسال يرجع خطأ بصيغة hooks ({ error: { http_code, message } }) فيصل للمستخدم كفشل طلب الرمز.

import { NextRequest, NextResponse } from "next/server";
import { verifyStandardWebhook } from "@/lib/standard-webhooks";
import { readBoundedWebhookBody, parseSmsHookPayload, WebhookBodyError } from "@/lib/sms-hook-input";
import { sendOtpSms, SmsNotConfiguredError } from "@/lib/sms";
import { authRateLimit, checkCriticalRateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

function hookError(status: number, message: string) {
  return NextResponse.json({ error: { http_code: status, message } }, { status });
}

export async function POST(req: NextRequest) {
  const secret = process.env.SEND_SMS_HOOK_SECRET;
  if (!secret) {
    console.error("[auth/sms-hook] SEND_SMS_HOOK_SECRET غير مضبوط");
    return hookError(500, "خدمة الرسائل غير مهيّأة");
  }

  let rawBody: string;
  try { rawBody = await readBoundedWebhookBody(req); }
  catch (err) {
    return hookError(err instanceof WebhookBodyError ? err.status : 400, "طلب غير صالح أو أكبر من الحد المسموح");
  }
  if (!verifyStandardWebhook(rawBody, req.headers, secret)) {
    return hookError(401, "توقيع غير صالح");
  }
  const payload = parseSmsHookPayload(rawBody);
  if (!payload) return hookError(400, "بيانات التحقق غير صالحة");
  const { phone, otp } = payload;

  const allowance = await checkCriticalRateLimit(authRateLimit, `sms-otp:${phone}`);
  if (allowance.unavailable) return hookError(503, "خدمة التحقق غير متاحة مؤقتاً");
  if (!allowance.allowed) return hookError(429, "طلبات كثيرة، حاول بعد قليل");

  try {
    await sendOtpSms(phone, otp);
    return NextResponse.json({});
  } catch (err) {
    console.error("[auth/sms-hook]", err instanceof SmsNotConfiguredError ? err.message : err);
    return hookError(502, "تعذّر إرسال رمز التحقق، حاول مجدداً");
  }
}
