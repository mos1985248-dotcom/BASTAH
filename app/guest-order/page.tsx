import { Suspense } from "react";
import SiteShell from "@/components/layout/SiteShell";
import OrderStatus from "@/components/i18n/GuestOrderStatus";
export default function GuestOrderPage(){return <SiteShell><Suspense fallback={null}><OrderStatus/></Suspense></SiteShell>}
