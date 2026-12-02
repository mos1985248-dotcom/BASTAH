import { Suspense } from "react";
import OrderStatus from "@/components/i18n/GuestOrderStatus";
export default function Page(){return <Suspense fallback={<p>Loading order…</p>}><OrderStatus english/></Suspense>}
