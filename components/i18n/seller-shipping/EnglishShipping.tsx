"use client";
import { useCallback,useEffect,useRef,useState,type FormEvent } from "react";
import { api,ApiError } from "@/lib/api-client";
import { displayCity,sar } from "@/lib/i18n/catalog-en";
import s from "@/app/en/seller/seller.module.css";

const carriers="/api/stores/shipping";
const zonesPath="/api/stores/shipping-zones";
type Carrier={id:string;carrier:string;isActive:boolean;lastTestOk:boolean|null;customProviderId:string|null};
type Shipping={connected:Carrier[];supported:{carrier:string;displayNameAr:string}[];customProviders:{id:string;carrierKey:string;displayNameAr:string}[];platformFees:{basitaShippingFee:number;codFee:number}};
type Zone={id:string;nameAr:string;regions:string[];price:number;isFree:boolean;minOrderAmt?:number|null;minDays:number;maxDays:number;isActive:boolean};
type ZoneFields=Omit<Zone,"id"|"isActive">;
const brands:Record<string,string>={ARAMEX:"Aramex",SPL:"SPL",SMSA:"SMSA",DHL:"DHL",FEDEX:"FedEx",UPS:"UPS",AJEX:"AJEX"};

function ZoneForm({zone,busy,onSave,onCancel}:{zone:Zone|null;busy:boolean;onSave:(v:ZoneFields)=>void;onCancel:()=>void}){
  const [isFree,setFree]=useState(zone?.isFree??false);
  const [error,setError]=useState("");
  function save(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    const form=new FormData(event.currentTarget),get=(k:string)=>String(form.get(k)??"").trim();
    const nameAr=get("name"),regions=[...new Set(get("regions").split(/[,،\n]/).map(v=>v.trim()).filter(Boolean))];
    const price=isFree?0:Number(get("price")),minimum=get("minimum"),minDays=Number(get("minDays")),maxDays=Number(get("maxDays"));
    if(!nameAr||!regions.length||regions.length>30||!Number.isFinite(price)||price<0||price>1000||
      !Number.isInteger(minDays)||!Number.isInteger(maxDays)||minDays<0||minDays>30||maxDays<minDays||maxDays>60||
      (minimum&&(!Number.isFinite(Number(minimum))||Number(minimum)<0))){
      setError("Check the zone name, cities, price and delivery days.");return;
    }
    setError("");
    onSave({nameAr,regions,price,isFree,minDays,maxDays,...(minimum?{minOrderAmt:Number(minimum)}:{})});
  }
  return <form className={s.form} onSubmit={save} aria-label={zone?"Edit shipping zone":"Add shipping zone"}>
    <label>Zone name<input name="name" defaultValue={zone?.nameAr} required maxLength={60} dir="auto"/></label>
    <label>Cities or regions<textarea name="regions" defaultValue={zone?.regions.join("\n")} required rows={3} dir="auto"/></label>
    <small>Use one name per line, as it appears at checkout.</small>
    <label><input type="checkbox" checked={isFree} onChange={event=>setFree(event.target.checked)}/> Free shipping in this zone</label>
    {!isFree&&<label>Shipping price (SAR)<input name="price" type="number" min={0} max={1000} step="any" defaultValue={zone?.price} required/></label>}
    <label>Free shipping for orders over (SAR, optional)<input name="minimum" type="number" min={0} step="any" defaultValue={zone?.minOrderAmt??""}/></label>
    <label>Minimum delivery days<input name="minDays" type="number" min={0} max={30} defaultValue={zone?.minDays??2} required/></label>
    <label>Maximum delivery days<input name="maxDays" type="number" min={0} max={60} defaultValue={zone?.maxDays??5} required/></label>
    {error&&<p className={s.alert} role="alert">{error}</p>}
    <div className={s.actions}><button className={s.primary} disabled={busy}>Save zone</button><button type="button" className={s.secondary} onClick={onCancel} disabled={busy}>Cancel</button></div>
  </form>;
}
export default function EnglishShipping(){
  const [data,setData]=useState<Shipping|null>(null),[zones,setZones]=useState<Zone[]>([]);
  const [failed,setFailed]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
  const [editing,setEditing]=useState<Zone|"new"|null>(null),[busy,setBusy]=useState(false);
  const lock=useRef(false);
  const load=useCallback(async()=>{
    try{const [settings,result]=await Promise.all([api.get<Shipping>(carriers),api.get<{zones:Zone[]}>(zonesPath)]);
      setData(settings);setZones(result.zones);setFailed(false);
    }catch{setFailed(true);}
  },[]);
  useEffect(()=>{void load();},[load]);
  async function change(task:()=>Promise<unknown>,message:string,close=false){
    if(lock.current)return;
    lock.current=true;setBusy(true);setError("");setNotice("");
    try{await task();if(close)setEditing(null);setNotice(message);await load();}
    catch(err){
      const status=err instanceof ApiError?err.status:0;
      setError(status===401?"Your session expired. Sign in again.":status===403?"This account cannot change shipping settings.":"We couldn’t save the change. Check the details and try again.");
    }finally{lock.current=false;setBusy(false);}
  }
  const available=data?.supported.filter(option=>!data.connected.some(link=>link.carrier===option.carrier))??[];
  const custom=data?.customProviders.filter(option=>!data.connected.some(link=>link.customProviderId===option.id))??[];
  const saveZone=(fields:ZoneFields)=>void change(()=>editing&&editing!=="new"?api.patch(zonesPath+"/"+encodeURIComponent(editing.id),fields):api.post(zonesPath,fields),"Shipping zone saved.",true);
  return <>
    <section className={s.panel}><h1 className={s.heading}>Shipping and delivery</h1><p className={s.intro}>Connect a carrier or set manual delivery rates for the cities you serve.</p>
      <a className={s.secondary} href="/en/seller/settings#pickup">Manage stall pickup and location</a>
      {failed&&<p className={s.alert} role="alert">Shipping settings could not be loaded. <button onClick={()=>void load()}>Try again</button></p>}
      {error&&<p className={s.alert} role="alert">{error}</p>}
      {notice&&<p role="status">{notice}</p>}
      {!data&&!failed&&<p role="status">Loading shipping settings…</p>}
      {data&&<p>Platform shipping fee: {sar(data.platformFees.basitaShippingFee)} · Cash-on-delivery fee: {sar(data.platformFees.codFee)}. Applicable fees are added at checkout.</p>}
    </section>
    {data&&<>
      <section className={s.panel}><h2>Shipping carriers</h2>
        {!data.connected.length&&<p>No carriers connected yet.</p>}
        <ul className={s.inventory}>{data.connected.map(link=>{
          const name=link.customProviderId?data.customProviders.find(p=>p.id===link.customProviderId)?.displayNameAr??"Custom carrier":brands[link.carrier]??data.supported.find(p=>p.carrier===link.carrier)?.displayNameAr??link.carrier;
          const url=carriers+"/"+encodeURIComponent(link.id);
          return <li key={link.id}><div><strong><bdi>{name}</bdi></strong><p>{link.isActive?"Active":"Inactive"} · {link.lastTestOk===true?"Last check passed":link.lastTestOk===false?"Last check failed":"Not checked"}</p></div>
            <div className={s.actions}>
              <button type="button" className={s.secondary} disabled={busy} onClick={()=>void change(()=>api.patch(url,{isActive:!link.isActive}),"Carrier updated.")}>{link.isActive?"Disable carrier":"Enable carrier"}</button>
              <button type="button" className={s.secondary} disabled={busy} onClick={()=>{if(window.confirm("Disconnect this carrier from your stall?"))void change(()=>api.delete(url),"Carrier disconnected.");}}>Disconnect carrier</button>
            </div></li>;
        })}</ul>
        <div className={s.actions}>
          {available.map(option=><button key={option.carrier} className={s.primary} type="button" disabled={busy} onClick={()=>void change(()=>api.post(carriers,{carrier:option.carrier}),"Carrier connected.")}>Connect <bdi>{brands[option.carrier]??option.displayNameAr}</bdi></button>)}
          {custom.map(option=><button key={option.id} className={s.primary} type="button" disabled={busy} onClick={()=>void change(()=>api.post(carriers,{carrier:"CUSTOM",customProviderId:option.id}),"Carrier connected.")}>Connect <bdi>{option.displayNameAr}</bdi></button>)}
        </div>
      </section>
      <section className={s.panel}><h2>Shipping zones</h2>
        {!editing&&<button className={s.primary} type="button" onClick={()=>setEditing("new")} disabled={busy}>Add shipping zone</button>}
        {editing&&<ZoneForm key={editing==="new"?"new":editing.id} zone={editing==="new"?null:editing} onSave={saveZone} onCancel={()=>setEditing(null)} busy={busy}/>}
        {!zones.length&&<p>No shipping zones yet.</p>}
        <ul className={s.inventory}>{zones.map(zone=>{
          const url=zonesPath+"/"+encodeURIComponent(zone.id);
          return <li key={zone.id}><div><strong><bdi>{zone.nameAr}</bdi></strong><p>{zone.isActive?"Active":"Inactive"} · {zone.isFree?"Free shipping":sar(zone.price)} · {zone.minDays}–{zone.maxDays} days</p><p>{zone.regions.map(displayCity).join(", ")}</p>
            {zone.minOrderAmt!=null&&!zone.isFree&&<p>Free shipping over {sar(zone.minOrderAmt)}</p>}</div>
            <div className={s.actions}>
              <button type="button" className={s.secondary} disabled={busy} onClick={()=>setEditing(zone)}>Edit zone</button>
              <button type="button" className={s.secondary} disabled={busy} onClick={()=>void change(()=>api.patch(url,{isActive:!zone.isActive}),"Zone updated.")}>{zone.isActive?"Disable zone":"Enable zone"}</button>
              <button type="button" className={s.secondary} disabled={busy} onClick={()=>{if(window.confirm("Delete this shipping zone?"))void change(()=>api.delete(url),"Zone deleted.",true);}}>Delete zone</button>
            </div></li>;
        })}</ul>
      </section>
    </>}
  </>;
}
