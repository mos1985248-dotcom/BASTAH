"use client";
import { useCallback,useEffect,useRef,useState } from "react";
import { useCurrentUser } from "@/app/providers";
import { api } from "@/lib/api-client";
import { invalidateNavCounts } from "@/lib/nav-counts";
import { guestCartEnabled } from "@/lib/guest-cart";
import CartContactConsent from "@/components/cart/CartContactConsent";
import GuestCart from "@/components/cart/GuestCart";
import type { CartItemData } from "@/components/cart/types";
import { displayName,sar } from "@/lib/i18n/catalog-en";
import { displayStoreName } from "@/lib/i18n/store-name-en";
import s from "@/app/en/english.module.css";
export default function EnglishCart(){
 const {user,loading:userLoading}=useCurrentUser();
 const [items,setItems]=useState<CartItemData[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState(false),[busy,setBusy]=useState(false);
 const lock=useRef(false);
 const load=useCallback(async()=>{setLoading(true);setError(false);try{const r=await api.get<{items:CartItemData[]}>("/api/cart");setItems(r.items)}catch{setError(true)}finally{setLoading(false)}},[]);
 useEffect(()=>{if(user)void load();else setItems([])},[user?.id,load]);
 async function mutate(item:CartItemData,quantity:number){if(lock.current)return;lock.current=true;setBusy(true);setError(false);try{const url="/api/cart/"+encodeURIComponent(item.product.id);if(quantity===0)await api.delete(url+(item.variantId?"?variantId="+encodeURIComponent(item.variantId):""));else await api.patch(url,{quantity,variantId:item.variantId??undefined});invalidateNavCounts();await load()}catch{setError(true)}finally{lock.current=false;setBusy(false)}}
 const groups=new Map<string,CartItemData[]>();for(const item of items){const id=item.product.store.id;groups.set(id,[...(groups.get(id)??[]),item])}
 return <section className={s.wrap}><div className={s.section}><h1>Shopping cart</h1>{userLoading?<p>Loading cart…</p>:!user?guestCartEnabled?<GuestCart english/>:<a className={s.cta} href="/en/login?redirect=%2Fen%2Fcart">Sign in to shop</a>:loading?<p role="status">Loading cart…</p>:error?<p role="alert">Unable to update or load cart. <button onClick={()=>void load()}>Try again</button></p>:!items.length?<p>Your cart is empty. <a href="/en/marketplace">Explore the souk</a></p>:<><p className={s.note}>Each stall is checked out separately. Shipping, taxes and discounts are calculated at checkout.</p>{Array.from(groups,([id,lines])=>{const unavailable=lines.some(i=>i.product.status!=="ACTIVE"||i.quantity>(i.variant?.quantity??i.product.quantity));return <article className={s.card} key={id}><h2><bdi>{displayStoreName(lines[0].product.store)}</bdi></h2>{lines.map(i=><div className={s.cartLine} key={i.id}><div><a href={"/en/products/"+i.product.id}><bdi>{displayName(i.product)}</bdi></a>{i.variant&&<p><bdi>{displayName(i.variant)}</bdi></p>}<p>{sar(i.variant?.price??i.product.price)}</p></div><label>Quantity<input type="number" min={1} max={Math.min(i.variant?.quantity??i.product.quantity,99)} value={i.quantity} disabled={busy} onChange={e=>{const n=Number(e.target.value);if(Number.isInteger(n)&&n>=1&&n<=Math.min(i.variant?.quantity??i.product.quantity,99))void mutate(i,n)}}/></label><button type="button" disabled={busy} onClick={()=>void mutate(i,0)}>Remove</button></div>)}<p>Items subtotal: <strong>{sar(lines.reduce((sum,i)=>sum+i.quantity*(i.variant?.price??i.product.price),0))}</strong></p>{unavailable?<p>Review unavailable items before checkout.</p>:<a className={s.cta} href={"/en/checkout?store="+encodeURIComponent(id)}>Check out from this stall</a>}<CartContactConsent english storeId={id} storeName={displayStoreName(lines[0].product.store)}/></article>})}</>}</div></section>
}
