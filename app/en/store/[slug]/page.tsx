import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GOOD_STANDING_STATUSES } from "@/lib/subscription-limits";
import { prisma } from "@/lib/prisma";
import { displayName,displayCity } from "@/lib/i18n/catalog-en";
import EnglishStoreProducts from "@/components/i18n/EnglishStoreProducts";
import s from "../../english.module.css";
export const dynamic="force-dynamic";
type Props={params:Promise<{slug:string}>};
async function read(slug:string){return prisma.store.findFirst({where:{slug,status:"ACTIVE",subscription:{status:{in:GOOD_STANDING_STATUSES}}},select:{id:true,slug:true,nameAr:true,nameEn:true,city:true,shortDesc:true,description:true,coverImage:true,logo:true,isVerified:true,pickupEnabled:true,whatsapp:true,avgRating:true,totalReviews:true}})}
export async function generateMetadata({params}:Props):Promise<Metadata>{const {slug}=await params;const store=await read(slug);return {title:store?displayName(store):"Shop unavailable",alternates:{canonical:"/en/store/"+encodeURIComponent(slug),languages:{ar:"/store/"+encodeURIComponent(slug),en:"/en/store/"+encodeURIComponent(slug)}}}}
export default async function Page({params}:Props){const {slug}=await params;const store=await read(slug);if(!store)notFound();return <div className={s.wrap}><section className={s.section}><a href="/en/marketplace?view=stores">← Back to the Souk</a><div className={s.storeHero}>{store.coverImage&&<img src={store.coverImage} alt="" decoding="async"/>}<div><h1><bdi>{displayName(store)}</bdi></h1><p><bdi>{displayCity(store.city)}</bdi>{store.isVerified?" · Verified shop":""}</p>{store.totalReviews>0&&<p>Rating: {store.avgRating.toFixed(1)} / 5 ({store.totalReviews})</p>}{store.pickupEnabled&&<p>Pickup may be available. Confirm during checkout.</p>}{store.whatsapp&&<a className={s.cta} href={"https://wa.me/"+store.whatsapp.replace(/\D/g,"")} target="_blank" rel="noopener noreferrer">Contact shop on WhatsApp</a>}</div></div>{(store.description||store.shortDesc)&&<article className={s.card}><h2>About this shop</h2><p dir="auto" lang="ar">{store.description||store.shortDesc}</p><p className={s.note}>Original merchant description.</p></article>}<EnglishStoreProducts storeId={store.id}/><p><a href={"/store/"+encodeURIComponent(slug)}>Full shop features and contact details (Arabic)</a></p></section></div>}
