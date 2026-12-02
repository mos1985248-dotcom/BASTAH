import { Suspense } from "react";
import EnglishOrder from "@/components/i18n/EnglishOrder";
export default async function Page({params}:{params:Promise<{id:string}>}){const {id}=await params;return <Suspense fallback={<p>Loading order…</p>}><EnglishOrder id={id}/></Suspense>}
