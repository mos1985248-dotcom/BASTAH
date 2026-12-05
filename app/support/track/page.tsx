import type { Metadata } from "next";
import SiteShell from "@/components/layout/SiteShell";
import SupportTracker from "@/components/support/SupportTracker";
import { trackingSecret } from "@/lib/support/tracking";
import { isTrackingReference } from "@/lib/support/tracking-proof";

export const metadata: Metadata = { title:"متابعة طلب دعم",robots:{index:false,follow:false} };
export default async function Page({searchParams}:{searchParams:Promise<{ref?:string|string[]}>}) {
  const {ref} = await searchParams;
  const initialReference = typeof ref === "string" && isTrackingReference(ref) ? ref : undefined;
  return <SiteShell><SupportTracker english={false} initialReference={initialReference} emailAvailable={!!trackingSecret()} /></SiteShell>;
}
