// components/home/HomeClient.tsx
"use client";

import type { ReactNode } from "react";
import { useCurrentUser } from "@/app/providers";
import SiteShell from "@/components/layout/SiteShell";
import HeroSection from "@/components/home/HeroSection";
import TrustBadgeBar from "@/components/home/TrustBadgeBar";
import MuniraShowcase from "@/components/home/MuniraShowcase";
import DaftariShowcase from "@/components/home/DaftariShowcase";
import ProductToolsShowcase from "@/components/home/ProductToolsShowcase";
import StoryBlogCTARow from "@/components/home/StoryBlogCTARow";
import WhyBasita from "@/components/home/WhyBasita";
import SectionBand from "@/components/home/SectionBand";
import { t } from "@/theme";
import RevealOnScroll from "./RevealOnScroll";
import reveal from "./homeReveal.module.css";

export default function HomeClient({ categories, stalls, plans }: { categories: ReactNode; stalls: ReactNode; plans: ReactNode }) {
  const { user, loading } = useCurrentUser();

  // زر "ابدأ متجرك" يظهر فقط للزائر أو المشتري بدون متجر —
  // التاجر عنده متجر أصلاً
  const showStartStore =
    !loading && (!user || (user.role !== "SELLER" && !user.store));
  const freeStartHref = !showStartStore
    ? undefined
    : !user ? "/register" : user.role === "BUYER" ? "/dashboard/create-store" : undefined;

  return (
    <SiteShell homeMobileNav>
      <RevealOnScroll>
        <div className={reveal.mobilePress} style={{ background: t.colors.heritage.sand }}>
          {/* رحلة المتسوّق أولاً */}
          <HeroSection />

          {/* شريط الثقة + الأقسام — منطقة واحدة مضغوطة */}
          <SectionBand tone="white" divider={false}>
            <div className="basita-home-discovery-bar">
              <TrustBadgeBar />
              {categories}
            </div>
          </SectionBand>

          {/* المتاجر المميزة */}
          <SectionBand tone="white">
            {stalls}
          </SectionBand>

          {/* لماذا بسطة */}
          <SectionBand tone="transparent" divider={false}>
            <WhyBasita />
          </SectionBand>

          {/* أدوات التاجر */}
          <SectionBand tone="white">
            <MuniraShowcase />
            <ProductToolsShowcase />
            <DaftariShowcase />
          </SectionBand>

          {/* الخطط والاشتراك */}
          <SectionBand tone="transparent" divider={false}>
            {plans}
          </SectionBand>

          {/* الإقفال النهائي */}
          <SectionBand tone="tint">
            <StoryBlogCTARow startStoreHref={freeStartHref} />
          </SectionBand>
        </div>
      </RevealOnScroll>
    </SiteShell>
  );
}
