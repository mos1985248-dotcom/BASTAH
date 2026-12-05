import type { Metadata } from "next";
import { bilingualMetadata } from "@/lib/share-metadata";
import {prisma} from "@/lib/prisma";
import OfferCard from "@/components/offers/OfferCard";
import s from "../english.module.css";
export const metadata: Metadata = bilingualMetadata("en", "/offers", {
  title: "Offers and discount codes",
  description: "Discover current offers and discount codes from stalls on Bastah Mart.",
});
export const dynamic="force-dynamic";
export default async function Page(){const offers=await prisma.coupon.findMany({where:{isActive:true,OR:[{expiresAt:null},{expiresAt:{gt:new Date()}}]},select:{id:true,code:true,discountType:true,discountValue:true,minOrderAmt:true,expiresAt:true,store:{select:{nameAr:true,nameEn:true,slug:true}}},orderBy:{createdAt:"desc"},take:40});return <div className={s.wrap}><section className={s.section}><div className={s.heading}><h1>Offers and discount codes</h1><p>Discover current stall offers. Eligibility is confirmed at checkout.</p></div>{!offers.length?<p>No active offers at the moment.</p>:<div className={s.ticketGrid}>{offers.map(offer=><OfferCard key={offer.id} offer={{...offer,expiresAt:offer.expiresAt?.toISOString()??null}} english />)}</div>}</section></div>}
