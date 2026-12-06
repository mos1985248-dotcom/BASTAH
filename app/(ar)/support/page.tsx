import { bilingualMetadata } from "@/lib/share-metadata";
import type { Metadata } from "next";
import SiteShell from "@/components/layout/SiteShell";
import { uiVars } from "@/components/ui/vars";
import SupportContactChannels from "@/components/support/SupportContactChannels";
import SupportForm from "@/components/support/SupportForm";
import s from "@/components/support/support-form.module.css";

export const metadata: Metadata = bilingualMetadata("ar", "/support", {
  title: "طلب دعم | بسطة مارت",
  description: "إرسال طلب دعم إلى بسطة مارت أو متابعة تذكرة بدون تسجيل الدخول.",
});

export default function SupportPage() {
  return <SiteShell><main className={s.page} style={uiVars} lang="ar" dir="rtl" data-munira-clear>
    <div className={s.card}>
      <h1>طلب دعم</h1>
      <p>يمكن إرسال طلب دعم أو متابعة تذكرة موجودة من دون تسجيل الدخول.</p>
      <p className={s.copy}><a href="/support/track">متابعة التذكرة</a> · <a href="/faq">الأسئلة الشائعة</a></p>
      <SupportContactChannels locale="ar" />
      <SupportForm locale="ar" />
    </div>
  </main></SiteShell>;
}
