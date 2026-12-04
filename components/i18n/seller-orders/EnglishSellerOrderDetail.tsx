"use client";
import { useEffect,useRef,useState } from "react";
import { useCurrentUser } from "@/app/providers";
import { api,ApiError } from "@/lib/api-client";
import { displayCity,displayName,sar } from "@/lib/i18n/catalog-en";
import { orderStatusEn,paymentMethodEn } from "@/lib/i18n/order-en";
import { isOnlinePayment } from "@/lib/payment-integrity";
import { getNextStatusOptions,type OrderDetail } from "@/components/dashboard/orderDetailLogic";
import EnglishCourierDispatch from "./EnglishCourierDispatch";
import s from "@/app/en/seller/seller.module.css";

type Detail=Omit<OrderDetail,"items">&{store:{id:string};items:(OrderDetail["items"][number]&{id?:string;nameEn?:string|null})[];shipments?:{id:string;carrier:string|null;trackingNumber:string|null}[]};
const actions:Record<string,string>={PROCESSING:"Start preparing",SHIPPED:"Mark as shipped",DELIVERED:"Mark as delivered",CANCELLED:"Cancel order"};
function receiptHref(id:string,value?:string|null){
  const proofPath="/api/orders/"+encodeURIComponent(id)+(id.startsWith("guest_")?"/guest-proof":"/bank-transfer-proof");
  const prefix=proofPath+"?key=";
  return value?.startsWith(prefix)&&/^[a-f0-9-]{36}$/i.test(value.slice(prefix.length))?value:null;
}

export default function EnglishSellerOrderDetail({id}:{id:string}){
  const {user}=useCurrentUser();
  const storeId=user?.store?.id;
  const path="/api/orders/"+encodeURIComponent(id),key=JSON.stringify([storeId,id]);
  const [result,setResult]=useState<{key:string;order:Detail|null}|null>(null),[retry,setRetry]=useState(0);
  const [feedback,setFeedback]=useState(""),[error,setError]=useState(""),[confirm,setConfirm]=useState(""),[busy,setBusy]=useState(false);
  const [tracking,setTracking]=useState({trackingNumber:"",carrier:""});
  const lock=useRef(false);
  useEffect(()=>{
    if(!storeId)return;
    let active=true;
    api.get<{order:Detail}>(path).then(({order})=>{if(active)setResult({key,order:order.store?.id===storeId?order:null});})
      .catch(()=>{if(active)setResult({key,order:null});});
    return ()=>{active=false;};
  },[path,key,retry,storeId]);
  const current=result?.key===key?result:null;
  const order=current?.order;
  const pickup=order?.fulfillmentMethod==="PICKUP";
  const onlinePending=!!order&&isOnlinePayment(order.paymentMethod)&&order.paymentStatus!=="PAID";
  const unpaidTransfer=order?.paymentMethod==="BANK_TRANSFER"&&order.paymentStatus!=="PAID";
  const receipt=receiptHref(id,order?.bankTransferProofUrl);
  const next=order&&!onlinePending?(getNextStatusOptions(order)??[])
    .map(({value})=>pickup&&value==="SHIPPED"?"DELIVERED":value)
    .filter(value=>!(value==="CANCELLED"&&order.paymentStatus==="PAID")&&(!unpaidTransfer||receipt||value==="CANCELLED")):[];
  async function update(status:string){
    if(!order||!next.includes(status)||lock.current)return;
    lock.current=true;setBusy(true);setError("");setFeedback("");
    try{
      const {order:updated}=await api.patch<{order:Pick<Detail,"status"|"paymentStatus">}>(path,{
        status,...(status==="SHIPPED"&&!pickup?{trackingNumber:tracking.trackingNumber.trim()||undefined,carrier:tracking.carrier.trim()||undefined}:{}),
      });
      setResult({key,order:{...order,status:updated.status,paymentStatus:updated.paymentStatus}});
      setFeedback("Order status updated.");setRetry(n=>n+1);
    }catch(err){
      setError(err instanceof ApiError&&err.status===409?"This order changed or its payment hasn’t been verified. Review the current status.":"We couldn’t update this order. Check the current status before trying again.");
      setRetry(n=>n+1);
    }finally{lock.current=false;setBusy(false);setConfirm("");}
  }
  const actionLabel=(status:string)=>status==="PROCESSING"&&unpaidTransfer?"Confirm transfer and start preparing":status==="DELIVERED"&&pickup?"Mark as collected":actions[status]??"Update status";
  return <>
    <section className={s.panel}><a href="/en/seller/orders">Back to orders</a>
      <h1 className={s.heading}>{order?<>Order <bdi>{order.orderNumber}</bdi></>:"Order details"}</h1>
      {!current?<p role="status">Loading order…</p>:!order?<p className={s.alert} role="alert">This order is unavailable in your seller workspace. <button onClick={()=>setRetry(n=>n+1)}>Try again</button></p>:<>
        <p>Order status: <strong>{orderStatusEn[order.status]??"Unknown status"}</strong></p>
        <p>Payment: {paymentMethodEn[order.paymentMethod]??"Unknown method"} · {orderStatusEn[order.paymentStatus]??"Unknown"}</p>
        <h2>Items</h2><ul className={s.inventory}>{order.items.map((item,index)=><li key={item.id??index}><span><bdi>{displayName(item)}</bdi> × {item.quantity}</span><strong>{sar(item.total)}</strong></li>)}</ul>
        <p><strong>Total: {sar(order.total)}</strong></p>
        <h2>{pickup?"Pickup details":"Delivery details"}</h2>
        <p><bdi>{order.shippingName}</bdi> · <bdi>{order.shippingPhone}</bdi></p>
        <p><bdi>{displayCity(order.shippingCity)}</bdi>{!pickup&&<> · <bdi>{order.shippingAddress}</bdi></>}</p>
        {order.buyerNotes&&<p>Buyer’s note: <bdi>{order.buyerNotes}</bdi></p>}
        {!pickup&&order.shipments?.some(item=>item.trackingNumber)&&<ul>{order.shipments.filter(item=>item.trackingNumber).map(item=><li key={item.id}><bdi>{item.carrier} · {item.trackingNumber}</bdi></li>)}</ul>}
      </>}
    </section>
    {order?.paymentMethod==="BANK_TRANSFER"&&<section className={s.panel}><h2>Bank transfer proof</h2>{receipt?<><p>Transfer reference: <bdi>{order.bankTransferReference||"Not provided"}</bdi></p><a href={receipt} target="_blank" rel="noopener noreferrer">Open transfer receipt (new tab)</a></>:<p>No transfer receipt is available.</p>}</section>}
    {order&&<section className={s.panel}><h2>Update order</h2>
      {feedback&&<p role="status">{feedback}</p>}{error&&<p className={s.alert} role="alert">{error}</p>}
      {onlinePending?<p>Wait for online payment to be verified before processing.</p>:unpaidTransfer&&!receipt?<p>The buyer hasn’t uploaded proof yet.</p>:!next.length&&<p>There are no further actions for this status.</p>}
      {!pickup&&next.includes("SHIPPED")&&<fieldset className={s.form} disabled={busy}><legend>Shipping information (optional)</legend>
        <label>Tracking number<input value={tracking.trackingNumber} maxLength={100} onChange={e=>setTracking(p=>({...p,trackingNumber:e.target.value}))}/></label>
        <label>Carrier<input value={tracking.carrier} maxLength={50} onChange={e=>setTracking(p=>({...p,carrier:e.target.value}))}/></label>
      </fieldset>}
      <div className={s.actions}>{next.map(value=><button key={value} className={value==="CANCELLED"?s.secondary:s.primary} disabled={busy||!!confirm} onClick={()=>value==="CANCELLED"||value==="DELIVERED"||value==="PROCESSING"&&unpaidTransfer?setConfirm(value):void update(value)}>{actionLabel(value)}</button>)}</div>
      {confirm&&<div role="group" aria-label="Confirm order change">
        <p>{confirm==="CANCELLED"?"Cancel this order?":confirm==="PROCESSING"?"Confirm only after you verify the transfer in your bank account.":pickup?"Confirm that the customer collected the order.":order.paymentMethod==="CASH_ON_DELIVERY"?"Confirm delivery and that cash was collected.":"Confirm that the customer received the order."}</p>
        <div className={s.actions}><button className={s.primary} disabled={busy} onClick={()=>void update(confirm)}>Confirm change</button><button className={s.secondary} disabled={busy} onClick={()=>setConfirm("")}>Go back</button></div>
      </div>}
    </section>}
    {order&&!pickup&&!onlinePending&&["CONFIRMED","PROCESSING"].includes(order.status)&&<EnglishCourierDispatch orderId={id}/>}
  </>;
}
