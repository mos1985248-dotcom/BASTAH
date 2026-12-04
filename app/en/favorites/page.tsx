"use client";
import { useEffect,useState } from "react";
import { useCurrentUser } from "@/app/providers";
import { api } from "@/lib/api-client";
import { invalidateNavCounts } from "@/lib/nav-counts";
import { EnglishProductCard,type EnglishProduct } from "@/components/i18n/EnglishMarketCards";
import s from "../english.module.css";
export default function Page(){const {user,loading}=useCurrentUser();const [items,setItems]=useState<{id:string;product:EnglishProduct}[]|null>(null),[error,setError]=useState(false),[busy,setBusy]=useState<string|null>(null);
 useEffect(()=>{let active=true;setItems(null);setError(false);if(user)api.get<{items:{id:string;product:EnglishProduct}[]}>("/api/wishlist").then(d=>{if(active)setItems(d.items)}).catch(()=>{if(active)setError(true)});return()=>{active=false}},[user?.id]);
 return <div className={s.wrap}><section className={s.section}><h1>Favourites</h1>{loading?<p>Loading…</p>:!user?<a href="/en/login?redirect=%2Fen%2Ffavorites">Sign in</a>:error?<p role="alert">Unable to load or update favourites. Refresh to retry.</p>:items===null?<p>Loading favourites…</p>:!items.length?<p>No favourites yet.</p>:<div className={s.ticketGrid}>{items.map(i=><div key={i.id}><EnglishProductCard product={i.product}/><button disabled={busy!==null} onClick={async()=>{setBusy(i.id);try{await api.delete("/api/wishlist/"+i.product.id);setItems(p=>p?.filter(x=>x.id!==i.id)??[]);invalidateNavCounts()}catch{setError(true)}finally{setBusy(null)}}}>Remove from favourites</button></div>)}</div>}</section></div>
}
