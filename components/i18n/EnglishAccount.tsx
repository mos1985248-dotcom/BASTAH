"use client";
import { useEffect,useState } from "react";
import { useRouter } from "next/navigation";
import { englishAccountPath,englishSignInHref } from "@/lib/i18n/english-account";
import { useCurrentUser } from "@/app/providers";
import { api } from "@/lib/api-client";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";
import { NotificationBell } from "@/components/NotificationBell";
import { useAddressBook } from "@/hooks/useAddressBook";
import { displayCity,sar } from "@/lib/i18n/catalog-en";
import { displayStoreName } from "@/lib/i18n/store-name-en";
import { orderStatusEn } from "@/lib/i18n/order-en";
import type { BuyerOrder } from "@/components/account/RecentOrdersList";
import s from "@/app/en/english.module.css";
export default function EnglishAccount(){
 const {user,loading,error:sessionError,refresh}=useCurrentUser();
 const router=useRouter();
 useEffect(()=>{
  if(!loading&&!sessionError&&!user){
   const {search,hash}=window.location;
   router.replace(englishSignInHref(englishAccountPath+search+hash));
  }
 },[loading,sessionError,user,router]);
 const [orders,setOrders]=useState<BuyerOrder[]|null>(null),[page,setPage]=useState(1),[pages,setPages]=useState(0),[error,setError]=useState(false);
 const addresses=useAddressBook(!!user);
 useEffect(()=>{let active=true;setOrders(null);setError(false);if(user)api.get<{orders:BuyerOrder[];pagination:{pages:number}}>("/api/orders?view=buyer&limit=20&page="+page).then(d=>{if(active){setOrders(d.orders);setPages(d.pagination.pages)}}).catch(()=>{if(active)setError(true)});return()=>{active=false}},[user?.id,page]);
 const fields=[["name","Full name"],["phone","Saudi mobile (+9665XXXXXXXX)"],["city","City (official delivery name)"],["region","Region"],["address","Full address"]] as const;
 if(loading)return <p role="status">Loading account…</p>;
 if(!user){
  if(sessionError)return <article className={s.article}><p role="alert">Unable to check your session. <button type="button" onClick={()=>void refresh()}>Try again</button></p></article>;
  return <p role="status">Opening sign in…</p>;
 }
 return <div className={s.wrap}><section className={s.section}><div className={s.accountHeading}><h1>My account</h1><NotificationBell key={user.id} userId={user.id} locale="en" inAccount /></div><div className={s.card}><h2>Welcome, <bdi>{user.name}</bdi></h2><p>{user.email}</p><div className={s.actions}>{user.role==="SELLER"&&<a href="/en/seller">Seller dashboard</a>}<a href="/en/cart">Shopping cart</a><a href="/en/favorites">Favourites</a><a href="/en/account/terms">Terms and privacy</a><a href="/en/support">Support</a><button onClick={async()=>{const {error}=await getSupabaseBrowserClient().auth.signOut();if(!error)window.location.assign("/en");else setError(true)}}>Sign out</button></div></div>
 <section id="orders" className={s.section}><h2>My orders</h2>{error?<p role="alert">Unable to load account information. Refresh to retry.</p>:orders===null?<p>Loading orders…</p>:!orders.length?<p>No orders yet.</p>:<div className={s.grid}>{orders.map(o=><a className={s.card} key={o.id} href={"/en/orders/"+o.id}><h3><bdi>{displayStoreName(o.store)}</bdi></h3><p>{o.orderNumber}</p><p>{orderStatusEn[o.status]||o.status}</p><strong>{sar(o.total)}</strong></a>)}</div>}{pages>1&&<div className={s.pagination}><button disabled={page===1} onClick={()=>setPage(p=>p-1)}>Previous</button><span>Page {page} of {pages}</span><button disabled={page>=pages} onClick={()=>setPage(p=>p+1)}>Next</button></div>}</section>
 <section className={s.card}><h2>Saved addresses</h2>{addresses.addresses.map(a=><p key={a.id}><bdi>{a.name}</bdi> · <bdi>{displayCity(a.city)}</bdi> · <bdi>{a.address}</bdi>{a.isDefault?" (Default)":""}</p>)}{!addresses.showAddressForm?<button onClick={()=>addresses.setShowAddressForm(true)}>Add address</button>:<div className={s.purchase}>{fields.map(([key,label])=><label key={key}>{label}<input value={addresses.addrForm[key]} onChange={e=>addresses.setAddrForm(p=>({...p,[key]:e.target.value}))}/></label>)}<button onClick={()=>void addresses.handleAddAddress()}>Save address</button>{addresses.error&&<p role="alert">Check the address details and Saudi mobile number.</p>}</div>}</section>
 <p className={s.note}><a href="/account">Other profile and seller settings (Arabic)</a></p></section></div>
}
