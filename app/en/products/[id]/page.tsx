import type { Metadata } from "next";
import { cache } from "react";
import { notFound } from "next/navigation";
import { getProductDetail } from "@/lib/product-detail-read";
import { displayName,displayCity,displayCategory,sar } from "@/lib/i18n/catalog-en";
import { displayStoreName } from "@/lib/i18n/store-name-en";
import ProductGallery from "@/components/product/ProductGallery";
import ticket from "@/components/product/buy.module.css";
import s from "../../english.module.css";
import EnglishPurchase from "@/components/i18n/EnglishPurchase";
export const dynamic="force-dynamic";
const read=cache((id:string)=>getProductDetail(id,true));
type Props={params:Promise<{id:string}>};
export async function generateMetadata({params}:Props):Promise<Metadata>{const {id}=await params;const p=await read(id);return {title:p?displayName(p):"Product unavailable",description:p?.shortDescEn??undefined,alternates:{canonical:"/en/products/"+encodeURIComponent(id),languages:{ar:"/products/"+encodeURIComponent(id),en:"/en/products/"+encodeURIComponent(id)}}}}
export default async function Page({params}:Props){const {id}=await params;const p=await read(id);if(!p)notFound();const imageUrls=[...new Set([p.mainImage,...p.productImages.map(i=>i.url),...(p.images??[])].filter((v):v is string=>Boolean(v)))];
 const images=imageUrls.map((url,position)=>p.productImages.find(i=>i.url===url)??{id:url,url,thumbnailUrl:url,isCover:position===0,position});
 const description=p.descEn?.trim()||p.shortDescEn?.trim();const arabic=p.descAr||p.shortDescAr;return <div className={s.wrap} data-product-detail><section className={s.section}><a href={"/en/store/"+encodeURIComponent(p.store.slug)}>← <bdi>{displayStoreName(p.store)}</bdi></a><div className={s.detailGrid}><ProductGallery images={images} mainImage={p.mainImage} videoUrl={p.videoUrl} nameAr={displayName(p)} isFeatured={p.isFeatured} english />
 <article className={s.card}><h1 className={ticket.name}><bdi>{displayName(p)}</bdi></h1><p>{p.category?<bdi>{displayCategory(p.category)}</bdi>:null}</p>{p.totalReviews>0&&<p>Rating: {p.avgRating.toFixed(1)} / 5 ({p.totalReviews})</p>}{p.isHandmade&&<span className={ticket.handmade}>Handmade</span>}<h2>Description</h2>{description?<p>{description}</p>:arabic?<><p dir="auto" lang="ar">{arabic}</p><p className={s.note}>Original Arabic description; English translation not yet available.</p></>:<p>No description provided.</p>}{p.variants.length>0&&<><h2>Available options</h2><ul>{p.variants.map(v=><li key={v.id}><bdi>{v.nameEn?.trim()||v.nameAr}</bdi>{v.price!==null?" · "+sar(v.price):""} · {v.quantity>0?"In stock":"Out of stock"}</li>)}</ul></>}<EnglishPurchase id={id}/><p><a href="/en/shipping-policy">Shipping and delivery</a> · <a href="/en/returns-policy">Returns</a></p><p>Sold by <a href={"/en/store/"+encodeURIComponent(p.store.slug)}><bdi>{displayStoreName(p.store)}</bdi></a> · <bdi>{displayCity(p.store.city)}</bdi></p></article></div></section></div>}
