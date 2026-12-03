// components/marketplace/StoreGrid.tsx
import { AlertTriangle } from "lucide-react";
import { displayCity } from "@/lib/i18n/catalog-en";
import { displayStoreName, displayStoreNameLanguage } from "@/lib/i18n/store-name-en";
import { uiVars } from "@/components/ui/vars";
import EmptyState from "@/components/ui/EmptyState";
import Skeleton from "@/components/ui/Skeleton";
import StallCard from "@/components/home/StallCard";
import type { HomeStore } from "@/components/home/StoreCard";
import s from "./market.module.css";
import DesktopHeritageGate from "./DesktopHeritageGate";
import MobileHeritageGate from "./MobileHeritageGate";

export default function StoreGrid({
  stores,
  english = false,
  loading,
  error,
  onRetry,
}: {
  stores: HomeStore[];
  english?: boolean;
  loading: boolean;
  error: string;
  onRetry?: () => void;
}) {
  // أجواء الممشى: زينة معلّقة فوق البسطات وأرضية تحتها
  const walkway = (grid: React.ReactNode, showClosing = false) => (
    <div className={s.walkway} data-stall-walkway style={uiVars}>
      <div className={s.bunting} aria-hidden="true" />
      <MobileHeritageGate welcome={english ? "Welcome to our souk" : undefined} />
      <DesktopHeritageGate welcome={english ? "Welcome to our souk" : undefined} />
      {grid}
      <div className={s.floor} aria-hidden="true" />
      {showClosing && <a className={s.walkwayClosing} href="#categories">{english ? "Browse more stalls" : "تصفّح المزيد من بسطاتنا"} <span aria-hidden="true">{english ? "→" : "←"}</span></a>}
    </div>
  );

  if (loading) {
    return walkway(
      <div className={s.storeGrid} data-stall-walkway-grid aria-busy="true">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} height={320} radius="24px" />
        ))}
      </div>,
    );
  }
  if (error) {
    return (
      <div className={s.notice} style={uiVars} role="alert">
        <AlertTriangle size={26} strokeWidth={1.8} aria-hidden="true" />
        <p>{english ? "Unable to load stalls." : error}</p>
        {onRetry && (
          <button type="button" className={s.retry} onClick={onRetry}>
            {english ? "Try again" : "إعادة المحاولة"}
          </button>
        )}
      </div>
    );
  }
  if (stores.length === 0) {
    return <EmptyState title={english ? "No stalls found" : "لا توجد متاجر حالياً"} description={english ? "Try a different category, city or search term." : "جرّب تغيير القسم أو كلمة البحث."} />;
  }
  return walkway(
    <div className={s.storeGrid} data-stall-walkway-grid>
      {stores.map((store) => (
        <StallCard key={store.id} store={store} fluid compact english={english ? {
          name: displayStoreName(store), nameLang: displayStoreNameLanguage(store),
          city: displayCity(store.city), description: store.shortDescEn,
        } : undefined} />
      ))}
    </div>,
    true,
  );
}
