import type { Metadata } from "next";
import EnglishMarketplace from "@/components/i18n/EnglishMarketplace";
export const metadata:Metadata={title:"The Heritage Souk",alternates:{canonical:"/en/marketplace",languages:{ar:"/marketplace",en:"/en/marketplace"}}};
export default async function Page({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const q=await searchParams;
 const value=(k:string)=>typeof q[k]==="string"?q[k] as string:"";
 return <EnglishMarketplace initial={{view:value("view")==="stores"?"stores":"products",search:value("search").slice(0,100),category:value("category"),city:value("city"),sort:"popular"}}/>;
}
