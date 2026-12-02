// components/auth/PhoneAuthForm.tsx
// الدخول/التسجيل برقم الجوال: خطوتان (رقم ← رمز). الرمز يُرسل عبر Supabase ثم /api/auth/sms-hook.
// login: لا يُنشئ حساباً (shouldCreateUser: false). register: يُنشئ حساباً بالاسم والدور المختارين.
// صف جدول users يُنشأ تلقائياً عند أول طلب مُصادَق (lib/auth.ts).
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Pencil } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";
import { normalizeSaudiMobile } from "@/lib/phone";
import { useCurrentUser } from "@/app/providers";
import AuthField from "./AuthField";
import AuthButton from "./AuthButton";
import AuthError from "./AuthError";
import { finishLogin } from "./finishLogin";
import s from "./auth.module.css";

function sendErrorMessage(err: { message: string; status?: number }): string {
  const msg = err.message.toLowerCase();
  if (msg.includes("signups not allowed") || msg.includes("user not found")) {
    return "لا يوجد حساب بهذا الرقم. أنشئ حساباً جديداً أولاً.";
  }
  if (err.status === 429 || msg.includes("rate limit") || msg.includes("too many") || msg.includes("seconds")) {
    return "طلبات كثيرة، انتظر قليلاً ثم حاول مجدداً.";
  }
  // رسائل مسار الـhook عندنا بالعربية (مثل: الدخول بالجوال متاح للأرقام السعودية فقط)
  return /[\u0600-\u06FF]/.test(err.message) ? err.message : "تعذّر إرسال الرمز، حاول مجدداً.";
}

export default function PhoneAuthForm({
  mode,
  name = "",
  role,
  redirectTo = null,
  english=false,
}: {
  mode: "login" | "register";
  name?: string;
  role?: "SELLER" | "BUYER";
  redirectTo?: string | null;
  english?:boolean;
}) {
  const tr=(ar:string,en:string)=>english?en:ar;
  const router = useRouter();
  const { refresh } = useCurrentUser();
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [cooldown]);

  const e164 = normalizeSaudiMobile(phone);

  const sendCode = async () => {
    if (loading || cooldown > 0) return;
    if (mode === "register" && name.trim().length < 2) {
      setError(tr("اكتب اسمك الكامل أولاً (حرفان على الأقل).","Enter your full name first (at least two characters)."));
      return;
    }
    if (!e164) {
      setError(tr("أدخل رقم جوال سعودي صحيح، مثل 0512345678","Enter a valid Saudi mobile number."));
      return;
    }

    setError("");
    setLoading(true);

    const { error: otpError } = await getSupabaseBrowserClient().auth.signInWithOtp({
      phone: e164,
      options: {
        shouldCreateUser: mode === "register",
        data: mode === "register" ? { name: name.trim(), role } : undefined,
      },
    });

    setLoading(false);
    if (otpError) {
      setError(english?"Unable to send the code. Check your Saudi mobile number or try again later.":sendErrorMessage(otpError));
      return;
    }

    setCode("");
    setStep("code");
    setCooldown(60);
  };

  const verify = async () => {
    if (loading) return;
    if (!e164 || !/^\d{4,10}$/.test(code.trim())) {
      setError(tr("أدخل رمز التحقق الذي وصلك.","Enter the verification code you received."));
      return;
    }

    setError("");
    setLoading(true);

    const { error: verifyError } = await getSupabaseBrowserClient().auth.verifyOtp({
      phone: e164,
      token: code.trim(),
      type: "sms",
    });

    if (verifyError) {
      setLoading(false);
      setError(tr("الرمز غير صحيح أو انتهت صلاحيته.","The code is invalid or expired."));
      return;
    }

    const message = await finishLogin(router, refresh, redirectTo);
    setLoading(false);
    if (message) setError(english?"Unable to access your account. Contact support.":message);
  };

  if (step === "code") {
    return (
      <div className={s.stack}>
        <p className={s.stepText}>
          {tr("أرسلنا رمز التحقق إلى","We sent a verification code to")} <strong dir="ltr">{e164}</strong>
        </p>

        <AuthField
          label={tr("رمز التحقق","Verification code")}
          value={code}
          onChange={(v) => setCode(v.replace(/\D/g, ""))}
          onKeyDown={(e) => e.key === "Enter" && verify()}
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={10}
          otp
        />

        <AuthError message={error} />

        <AuthButton
          onClick={verify}
          loading={loading}
          idleLabel={
            <>
              {tr("تأكيد ومتابعة","Verify and continue")}
              <ArrowLeft size={15} strokeWidth={2} />
            </>
          }
          loadingLabel={tr("جاري التحقق...","Verifying…")}
        />

        <div className={s.rowBetween}>
          <button type="button" className={s.linkBtn} onClick={() => { setStep("phone"); setError(""); }}>
            <Pencil size={13} strokeWidth={2} /> {tr("تغيير الرقم","Change number")}
          </button>
          <button type="button" className={s.linkBtn} disabled={cooldown > 0 || loading} onClick={sendCode}>
            {cooldown > 0 ? (english?`Resend in ${cooldown}s`:`إعادة الإرسال بعد ${cooldown} ث`) : tr("إعادة إرسال الرمز","Resend code")}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={s.stack}>
      <AuthField
        label={tr("رقم الجوال","Mobile number")}
        type="tel"
        value={phone}
        onChange={setPhone}
        onKeyDown={(e) => e.key === "Enter" && sendCode()}
        placeholder="05XXXXXXXX"
        inputMode="tel"
        autoComplete="tel"
        ltr
        hint={tr("أرقام الجوال السعودية فقط. سنرسل لك رمز تحقق.","Saudi mobile numbers only. We will send a verification code.")}
      />

      <AuthError message={error} />

      <AuthButton
        onClick={sendCode}
        loading={loading}
        idleLabel={
          <>
            {tr("إرسال رمز التحقق","Send verification code")}
            <ArrowLeft size={15} strokeWidth={2} />
          </>
        }
        loadingLabel={tr("جاري الإرسال...","Sending…")}
      />
    </div>
  );
}
