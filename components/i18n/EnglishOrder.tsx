"use client";
import { useCallback,useEffect,useRef,useState } from "react";
import { useSearchParams } from "next/navigation";
import { api } from "@/lib/api-client";
import { useCurrentUser } from "@/app/providers";
import { displayCity,sar } from "@/lib/i18n/catalog-en";
import { displayStoreName } from "@/lib/i18n/store-name-en";
import { orderStatusEn,paymentMethodEn } from "@/lib/i18n/order-en";
import type { OrderDetail } from "@/components/orders/types";
import BankTransferPayment from "@/components/orders/BankTransferPayment";
import s from "@/app/en/english.module.css";
export default function EnglishOrder({id}:{id:string}){
 const {user,loading}=useCurrentUser(),params=useSearchParams();
 const [order,setOrder]=useState<OrderDetail|null>(null),[error,setError]=useState(false),[verifyError,setVerifyError]=useState(false),[verifying,setVerifying]=useState(false);
 const lock=useRef(false),attempted=useRef(false);
 const load=useCallback(()=>{setError(false);return api.get<{order:OrderDetail}>("/api/orders/"+encodeURIComponent(id)+"?view=receipt").then(r=>setOrder(r.order)).catch(()=>{setOrder(null);setError(true)})},[id]);
 useEffect(()=>{if(user)void load();else setOrder(null)},[user?.id,load]);
 const verify=useCallback(async()=>{if(lock.current)return;lock.current=true;setVerifying(true);setVerifyError(false);try{const r=await api.post<{paymentStatus:string;orderStatus:string}>("/api/orders/"+encodeURIComponent(id)+"/verify-payment",{});setOrder(p=>p?{...p,paymentStatus:r.paymentStatus,status:r.orderStatus}:p)}catch{setVerifyError(true)}finally{lock.current=false;setVerifying(false)}},[id]);
 useEffect(()=>{if(!attempted.current&&order?.paymentMethod==="CREDIT_CARD"&&order.paymentStatus==="PENDING"&&(params.get("justPaid")==="1"||params.get("paymentReturn")==="1")){attempted.current=true;void verify()}},[order,params,verify]);
 return <article className={s.article}><h1>Order details</h1>{loading?<p>Checking account…</p>:!user?<a className={s.cta} href={"/en/login?redirect="+encodeURIComponent("/en/orders/"+id)}>Sign in</a>:error?<p role="alert">This order could not be loaded. <button onClick={()=>void load()}>Retry</button></p>:!order?<p role="status">Loading order…</p>:<><h2>Order {order.orderNumber}</h2><p>Stall: <bdi>{displayStoreName(order.store)}</bdi></p><p>Order status: {orderStatusEn[order.status]||order.status}</p><p>Payment: {paymentMethodEn[order.paymentMethod]||order.paymentMethod} · {orderStatusEn[order.paymentStatus]||order.paymentStatus}</p>
 {order.paymentMethod==="CREDIT_CARD"&&order.paymentStatus==="PENDING"&&<div className={s.card}><p>If you have already paid, verify the status instead of paying again.</p><button disabled={verifying} onClick={()=>void verify()}>{verifying?"Checking…":"Check payment status"}</button>{verifyError&&<p role="alert">Unable to verify now. Try checking again without paying again.</p>}</div>}
 {order.paymentMethod==="BANK_TRANSFER"&&order.paymentStatus!=="PAID"&&<BankTransferPayment english orderId={id} bankAccount={order.bankAccount} pickupInfo={order.pickupInfo} bankTransferSubmittedAt={order.bankTransferSubmittedAt} onSubmitted={()=>void load()}/>}
 <h2>Items</h2>{order.items.map((i,n)=><p key={n}><bdi>{i.nameAr}</bdi> × {i.quantity} — {sar(i.total)}</p>)}<dl>{[["Items",order.subtotal],["Shipping",order.shippingCost],["Cash-on-delivery fee",order.codFee],["Discount",-order.discountAmount],["Tax",order.taxAmount],["Total",order.total]].map(([label,value])=><div key={String(label)} className={s.priceRow}><dt>{label}</dt><dd>{sar(Number(value))}</dd></div>)}</dl><h2>Delivery details</h2><p><bdi>{displayCity(order.shippingCity)}</bdi> · <bdi>{order.shippingAddress}</bdi></p><a href="/en/account#orders">My orders</a> · <a href="/en/marketplace">Continue shopping</a></>}</article>
}
