
// app/login/page.tsx

import { Suspense } from "react";
import AuthShell from "@/components/auth/AuthShell";
import LoginClient from "./LoginClient";

export default function LoginPage() {
  return (
    <Suspense fallback={<AuthShell title="تسجيل الدخول" subtitle="حيّاك الله من جديد في بسطة مارت" scene="heritage"><div /></AuthShell>}>
      <LoginClient />
    </Suspense>
  );
}
