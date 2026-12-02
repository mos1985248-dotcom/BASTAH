import { Suspense } from "react";
import CheckoutContent from "@/components/checkout/CheckoutContent";
export default function Page(){return <Suspense fallback={<p>Loading checkout…</p>}><CheckoutContent english/></Suspense>}
