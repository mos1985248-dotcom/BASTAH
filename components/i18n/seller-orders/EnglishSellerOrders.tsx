"use client";
import { useEffect,useState } from "react";
import { api } from "@/lib/api-client";
import { displayName,sar } from "@/lib/i18n/catalog-en";
import { orderStatusEn } from "@/lib/i18n/order-en";
import s from "@/app/en/seller/seller.module.css";

type Order={id:string;orderNumber:string;status:string;paymentStatus:string;createdAt:string;total:number;buyer:{name:string|null}|null;items:{nameAr:string;nameEn?:string|null}[]};
type Result={orders:Order[];pagination:{pages:number}};
const statuses=["PENDING","CONFIRMED","PROCESSING","SHIPPED","DELIVERED","CANCELLED","REFUNDED"];
const dates=new Intl.DateTimeFormat("en-GB",{dateStyle:"medium",timeZone:"Asia/Riyadh"});
export default function EnglishSellerOrders(){
  const [status,setStatus]=useState(""),[query,setQuery]=useState(""),[page,setPage]=useState(1),[attempt,retry]=useState(0);
  const key=JSON.stringify([status,page,attempt]);
  const [result,setResult]=useState<{key:string;data?:Result}|null>(null);
  useEffect(()=>{
    let active=true;
    const params=new URLSearchParams({view:"seller",limit:"20",page:String(page)});
    if(status)params.set("status",status);
    api.get<Result>("/api/orders?"+params).then(data=>{if(active)setResult({key,data});}).catch(()=>{if(active)setResult({key});});
    return ()=>{active=false;};
  },[status,page,key]);
  const current=result?.key===key?result:null;
  const q=query.trim().toLowerCase();
  const orders=current?.data?.orders.filter(o=>!q||[o.orderNumber,o.buyer?.name,...o.items.map(displayName)].some(v=>v?.toLowerCase().includes(q)))??[];
  return <section className={s.panel}>
    <h1 className={s.heading}>Orders</h1>
    <p className={s.intro}>Review and fulfil purchases from your stall.</p>
    <div className={s.form}>
      <label>Order status <select value={status} onChange={e=>{setStatus(e.target.value);setPage(1);}}><option value="">All statuses</option>{statuses.map(value=><option key={value} value={value}>{orderStatusEn[value]}</option>)}</select></label>
      <label>Search this page <input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Order number, buyer or product" maxLength={100}/></label>
    </div>
    {!current?<p role="status">Loading your orders…</p>:!current.data?<p className={s.alert} role="alert">We couldn’t load your orders. <button onClick={()=>retry(n=>n+1)}>Try again</button></p>:<>
      {!orders.length?<p>{q||status?"No orders match these filters.":"No orders yet."}</p>:<ul className={s.inventory}>
        {orders.map(order=><li key={order.id}>
          <div><strong><bdi>{order.orderNumber}</bdi></strong><p>{orderStatusEn[order.status]??"Unknown status"} · {sar(order.total)} · <time dateTime={order.createdAt}>{dates.format(new Date(order.createdAt))}</time></p>
            <p><bdi>{order.buyer?.name||"Customer"}</bdi>{order.items[0]&&<> · <bdi>{displayName(order.items[0])}</bdi></>} · Payment: {orderStatusEn[order.paymentStatus]??"Unknown"}</p></div>
          <a className={s.secondary} href={"/en/seller/orders/"+encodeURIComponent(order.id)}>View order<span className="sr-only"> {order.orderNumber}</span></a>
        </li>)}
      </ul>}
      {current.data.pagination.pages>1&&<nav className={s.actions} aria-label="Order pages">
        <button className={s.secondary} disabled={page<=1} onClick={()=>setPage(n=>n-1)}>Previous page</button>
        <span>Page {page} of {current.data.pagination.pages}</span>
        <button className={s.secondary} disabled={page>=current.data.pagination.pages} onClick={()=>setPage(n=>n+1)}>Next page</button>
      </nav>}
    </>}
  </section>;
}
