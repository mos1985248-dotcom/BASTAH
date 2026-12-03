import type { Metadata } from "next";
import EnglishSellerOrderDetail from "@/components/i18n/seller-orders/EnglishSellerOrderDetail";
export const metadata: Metadata={title:"Order details"};
export default async function Page({params}:{params:Promise<{id:string}>}){return <EnglishSellerOrderDetail id={(await params).id}/>;}
