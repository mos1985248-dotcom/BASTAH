"use client";
import { useEffect,useRef,useState } from "react";
import { api } from "@/lib/api-client";
import { displayCity } from "@/lib/i18n/catalog-en";
import s from "@/app/en/seller/seller.module.css";

type CourierInfo={city:string;couriers:{id:string;name:string}[];current:{courierName:string|null;status:string}|null};
export default function EnglishCourierDispatch({orderId}:{orderId:string}){
  const orderPath="/api/orders/"+encodeURIComponent(orderId),path=orderPath+"/courier";
  const [info,setInfo]=useState<CourierInfo|null>(null),[selected,setSelected]=useState(""),[retry,setRetry]=useState(0),[error,setError]=useState("");
  const [busy,setBusy]=useState(false),[link,setLink]=useState("");
  const lock=useRef(false);
  useEffect(()=>{
    let active=true;
    api.get<CourierInfo>(path).then(data=>{
      if(!active)return;
      setInfo(data);
      setSelected(current=>data.couriers.some(c=>c.id===current)?current:data.couriers[0]?.id??"");
    }).catch(()=>{if(active)setError("We couldn’t load courier options.");});
    return ()=>{active=false;};
  },[path,retry]);
  async function assign(){
    if(lock.current||!info?.couriers.some(v=>v.id===selected))return;
    lock.current=true;setBusy(true);setLink("");setError("");
    try{
      const {waUrl}=await api.post<{waUrl:string}>(path,{courierId:selected});
      const url=new URL(waUrl);
      if(url.protocol!=="https:"||!["wa.me","api.whatsapp.com"].includes(url.hostname)||url.username||url.password||url.port)throw Error("Invalid WhatsApp URL");
      setLink(url.href);
    }catch{setError("We couldn’t prepare a WhatsApp message. Review the assignment before trying again.");}
    finally{setRetry(n=>n+1);setBusy(false);lock.current=false;}
  }
  return <section className={s.panel}><h2>Bastah courier</h2>
    {error&&<p className={s.alert} role="alert">{error} <button onClick={()=>{setError("");setRetry(n=>n+1);}}>Refresh options</button></p>}
    {!info&&!error&&<p role="status">Loading courier options…</p>}
    {info?.current&&<p>Assigned courier: <bdi>{info.current.courierName||"Not shown"}</bdi> · <a href={orderPath+"/shipping-label"} target="_blank" rel="noopener noreferrer">Print shipping label</a></p>}
    {info&&(info.couriers.length?<div className={s.form}><label>Courier <select value={selected} onChange={event=>{setSelected(event.target.value);setLink("");}}>{info.couriers.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
      <button type="button" className={s.primary} disabled={busy||!selected} onClick={()=>void assign()}>Assign courier and prepare WhatsApp message</button></div>:<p>No Bastah courier is available for <bdi>{displayCity(info.city)}</bdi>.</p>)}
    {link&&<p role="status">The courier is assigned. <a href={link} target="_blank" rel="noopener noreferrer">Open WhatsApp to send the message</a>.</p>}
  </section>;
}
