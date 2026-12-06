"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";
import { useCurrentUser } from "@/app/providers";
import AuthShell from "@/components/auth/AuthShell";
import AuthField from "@/components/auth/AuthField";
import AuthButton from "@/components/auth/AuthButton";
import AuthError from "@/components/auth/AuthError";
import AuthFooterLine from "@/components/auth/AuthFooterLine";
import AuthMethodTabs, { type AuthMethod } from "@/components/auth/AuthMethodTabs";
import GoogleButton from "@/components/auth/GoogleButton";
import PhoneAuthForm from "@/components/auth/PhoneAuthForm";
import { finishLogin, safeRedirect } from "@/components/auth/finishLogin";
import s from "@/components/auth/auth.module.css";

export default function LoginClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refresh } = useCurrentUser();

  const [method, setMethod] = useState<AuthMethod>("email");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  // callback يعيد إلى هنا بـ?error=oauth عند فشل الدخول عبر Google
  const [error, setError] = useState(searchParams.get("error") === "oauth" ? "تعذّر الدخول عبر Google، حاول مجدداً." : "");
  const [loading, setLoading] = useState(false);

  const redirectTo = searchParams.get("redirect");

  const handleSubmit = async () => {
    if (!email || !password) {
      setError("البريد الإلكتروني وكلمة المرور مطلوبان");
      return;
    }

    setError("");
    setLoading(true);

    const supabase = getSupabaseBrowserClient();

    const { error: authError } = await supabase.auth.signInWithPassword({ email, password });

    if (authError) {
      setLoading(false);
      setError(authError.status === 429 ? "طلبات كثيرة، حاول مجددًا بعد قليل." : "تعذّر تسجيل الدخول. تحقق من بياناتك أو استخدم طريقة الدخول الأصلية.");
      return;
    }

    const message = await finishLogin(router, refresh, redirectTo);
    setLoading(false);
    if (message) setError(message);
  };

  return (
    <AuthShell title="تسجيل الدخول" subtitle="حيّاك الله من جديد في بسطة مارت" scene="heritage">
      <div className={s.stack}>
        <GoogleButton label="المتابعة باستخدام Google" next={safeRedirect(redirectTo)} />

        <p className={s.divider}>أو</p>

        <AuthMethodTabs value={method} onChange={(m) => { setMethod(m); setError(""); }} />

        {method === "email" ? (
          <>
            <AuthField label="البريد الإلكتروني" placeholder="example@email.com" type="email" value={email} onChange={setEmail} autoComplete="email" />

            <AuthField
              label="كلمة المرور"
              placeholder="أدخل كلمة المرور"
              type="password"
              value={password}
              onChange={setPassword}
              onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
              autoComplete="current-password"
            />

            <AuthError message={error} />

            <AuthButton onClick={handleSubmit} loading={loading} idleLabel="تسجيل الدخول" loadingLabel="جاري تسجيل الدخول..." />
          </>
        ) : (
          <>
            {error && <AuthError message={error} />}
            <PhoneAuthForm mode="login" redirectTo={redirectTo} />
          </>
        )}

        <div className={s.footerLinks}>
          {method === "email" && <AuthFooterLine prompt="" linkLabel="نسيت كلمة المرور؟" href="/reset-password" />}
          <AuthFooterLine prompt="ليس لديك حساب؟" linkLabel="أنشئ حسابًا" href="/register" />
        </div>
      </div>
    </AuthShell>
  );
}
