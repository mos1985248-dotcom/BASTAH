// app/admin/page.tsx
"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Lock, Home } from "lucide-react";
import { useCurrentUser } from "@/app/providers";
import { uiVars } from "@/components/ui/vars";
import LoadingState from "@/components/dashboard/ui/LoadingState";
import s from "@/components/admin/admin.module.css";
import AdminSidebar from "@/components/admin/layout/AdminSidebar";
import AdminTopbar from "@/components/admin/layout/AdminTopbar";
import AdminMobileNav from "@/components/admin/layout/AdminMobileNav";
import { AdminSection } from "@/components/admin/layout/sections";
import AnalyticsTab from "@/components/admin/AnalyticsTab";
import StoresTab from "@/components/admin/StoresTab";
import TicketsTab from "@/components/admin/TicketsTab";
import UsersTab from "@/components/admin/UsersTab";
import BlogTab from "@/components/admin/BlogTab";
import AuditTab from "@/components/admin/AuditTab";
import SettingsSection from "@/components/admin/sections/SettingsSection";
import ShippingProvidersSection from "@/components/admin/sections/ShippingProvidersSection";
import IntegrationsSection from "@/components/admin/sections/IntegrationsSection";
import MuniraProviders from "@/components/admin/munira/MuniraProviders";
import EntitlementsAdmin from "@/components/admin/entitlements/EntitlementsAdmin";
import FinanceSection from "@/components/admin/finance/FinanceSection";
import CategoriesSection from "@/components/admin/sections/CategoriesSection";

// ⚠️ ملاحظة انتقالية: الهيكل (الشريط الجانبي والعلوي وتنقل الجوال) ومكتبة ui/ بالهوية الجديدة؛
// أقسام المحتوى تُعاد تصميماً قسماً بعد قسم (تعمل كما هي ومربوطة بنفس الـAPIs).
export default function AdminPage() {
  return <Suspense fallback={<LoadingState />}><AdminContent /></Suspense>;
}

function AdminContent() {
  const search = useSearchParams();
  const candidate = search.get("supportTicket");
  const ticketId = candidate && /^[a-z0-9_-]{1,128}$/i.test(candidate) ? candidate : undefined;
  const { user, loading } = useCurrentUser();
  const [section, setSection] = useState<AdminSection>("overview");

  useEffect(() => { if (ticketId) setSection("support"); }, [ticketId]);

  if (loading) {
    return <LoadingState />;
  }

  if (!user || (user.role !== "ADMIN" && user.role !== "SUPER_ADMIN")) {
    return (
      <div className={s.guard} style={uiVars}>
        <Lock size={44} strokeWidth={1.5} />
        <p className={s.guardText}>غير مصرّح لك بالوصول</p>
        <a href="/" className={s.guardLink}>
          <Home size={14} strokeWidth={1.8} />
          الرئيسية
        </a>
      </div>
    );
  }

  return (
    <div className={s.shell} style={uiVars}>
      <AdminSidebar active={section} onChange={setSection} ticketBadge={0} userName={user.name} />

      <div className={s.main}>
        <AdminTopbar active={section} userId={user.id} />

        <div className={s.content}>
          {section === "overview" && <AnalyticsTab />}
          {section === "finance" && <FinanceSection />}
          {section === "munira" && <MuniraProviders />}
          {section === "entitlements" && <EntitlementsAdmin />}
          {section === "stores" && <StoresTab />}
          {section === "categories" && <CategoriesSection />}
          {section === "support" && <TicketsTab initialTicketId={ticketId} />}
          {section === "users" && <UsersTab />}
          {section === "blog" && <BlogTab />}
          {section === "settings" && <SettingsSection />}
          {section === "shipping" && <ShippingProvidersSection />}
          {section === "integrations" && <IntegrationsSection />}
          {section === "audit" && <AuditTab />}
        </div>
      </div>

      <AdminMobileNav active={section} onChange={setSection} ticketBadge={0} />
    </div>
  );
}
