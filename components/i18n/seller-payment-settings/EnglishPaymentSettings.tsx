"use client";
import { useEffect,useRef,useState,type FormEvent } from "react";
import { api,ApiError } from "@/lib/api-client";
import s from "@/app/en/seller/seller.module.css";

const bankEndpoint="/api/stores/bank-transfer",gatewayEndpoint="/api/stores/payment-gateway";
type Bank={enabled:boolean;accountHolder:string|null;bankName:string|null;ibanPreview:string|null};
type Gateway={configured:boolean;connected:boolean;pending:boolean;mode:"test"|"live";publishableKey:string|null};
type Verification={code:string;expiresAt:string};
function message(cause:unknown,fallback:string){
  const status=cause instanceof ApiError?cause.status:0;
  return status===401?"Your session has expired. Please sign in again.":status===403?"Your stall cannot use this payment setting.":status===409?"There’s already a pending or connected setup. Check its status or contact support.":fallback;
}
export default function EnglishPaymentSettings(){
  return <><section className={s.panel}><a href="/en/seller/settings">Back to stall settings</a><h1 className={s.heading}>Checkout payment settings</h1><p className={s.intro}>Manage how shoppers pay your stall. Subscription invoices are under <a href="/en/seller/billing">Billing</a>.</p></section><BankSettings/><GatewaySettings/></>;
}
function BankSettings(){
  const [data,setData]=useState<Bank|null>(null),[error,setError]=useState(""),[retry,setRetry]=useState(0),[busy,setBusy]=useState(false);
  const lock=useRef(false);
  useEffect(()=>{
    let active=true;
    api.get<Bank>(bankEndpoint).then(v=>{if(active)setData(v);}).catch(e=>{if(active)setError(message(e,"We couldn’t load bank transfer settings."));});
    return()=>{active=false;};
  },[retry]);
  async function save(event?:FormEvent<HTMLFormElement>){
    event?.preventDefault();
    if(lock.current||!data)return;
    lock.current=true;setBusy(true);setError("");
    try{
      if(data.enabled){if(!window.confirm("Disable bank transfer for shoppers at checkout?"))return;await api.delete(bankEndpoint);}
      else if(event){
        const fields=new FormData(event.currentTarget);
        const get=(key:string)=>String(fields.get(key)??"").trim();
        const iban=get("iban").toUpperCase();
        if(!/^SA\d{22}$/.test(iban)){setError("Enter a Saudi IBAN starting with SA followed by 22 digits.");return;}
        await api.post(bankEndpoint,{iban,accountHolder:get("holder"),bankName:get("bank")});
        event.currentTarget?.reset();
      }
      setData(null);setRetry(n=>n+1);
    }catch(e){setError(message(e,"We couldn’t save bank transfer settings."));}
    finally{setBusy(false);lock.current=false;}
  }
  return <section className={s.panel}><h2>Bank transfer</h2>
    <p className={s.intro}>Shoppers transfer payment and upload a receipt. Check that the money reached your bank before confirming the order.</p>
    {error&&<p className={s.alert} role="alert">{error} {!data&&<button onClick={()=>{setError("");setRetry(n=>n+1);}}>Try again</button>}</p>}
    {!data&&!error&&<p role="status">Loading bank transfer settings…</p>}
    {data&&(data.enabled?<><p>Enabled · <bdi>{data.bankName}</bdi> · <bdi>{data.accountHolder}</bdi> · <bdi>{data.ibanPreview}</bdi></p>
      <button type="button" className={s.secondary} disabled={busy} onClick={()=>void save()}>Disable bank transfer</button></>
      :<form className={s.form} onSubmit={save}>
        <label>Saudi IBAN<input name="iban" dir="ltr" autoComplete="off" required maxLength={24} placeholder="SA…"/></label>
        <label>Account holder<input name="holder" dir="auto" required minLength={2} maxLength={100}/></label>
        <label>Bank name<input name="bank" dir="auto" required minLength={2} maxLength={100}/></label>
        <button className={s.primary} disabled={busy}>Enable bank transfer</button>
      </form>)}
  </section>;
}
function GatewaySettings(){
  const [data,setData]=useState<Gateway|null>(null),[retry,setRetry]=useState(0),[error,setError]=useState(""),[busy,setBusy]=useState(false),[code,setCode]=useState<Verification|null>(null),[notice,setNotice]=useState("");
  const lock=useRef(false);
  useEffect(()=>{
    let active=true;
    api.get<Gateway>(gatewayEndpoint).then(v=>{if(active)setData(v);}).catch(e=>{if(active)setError(message(e,"We couldn’t load Moyasar settings."));});
    return()=>{active=false;};
  },[retry]);
  useEffect(()=>{
    if(!code)return;
    const timer=setTimeout(()=>setCode(null),Math.max(0,Date.parse(code.expiresAt)-Date.now()));
    return()=>clearTimeout(timer);
  },[code]);
  async function act(action:"connect"|"refresh"|"resume"|"resend"|"code",fields?:{publishableKey:string;secretKey:string}){
    if(lock.current)return;
    lock.current=true;setBusy(true);setError("");setNotice("");
    if(action==="resend"||action==="code")setCode(null);
    try{
      if(action==="code"){
        const {verification}=await api.get<{verification:Verification|null}>(gatewayEndpoint+"/verification-code");
        if(verification&&Date.parse(verification.expiresAt)>Date.now())setCode(verification);
        else setNotice("No valid verification code is available.");
      }else{
        const next=await api.post<Gateway>(gatewayEndpoint,fields?fields:{action});setData(next);
        if(next.connected)setCode(null);
        if(action==="resend")setNotice("Verification code requested from Moyasar.");
      }
    }catch(e){setError(message(e,"We couldn’t complete the Moyasar request. Check your account and try again."));}
    finally{lock.current=false;setBusy(false);}
  }
  function connect(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    const form=event.currentTarget,fields=new FormData(form);
    const publishableKey=String(fields.get("pk")??"").trim(),secretKey=String(fields.get("sk")??"").trim();
    const mode=/^pk_(test|live)_/.exec(publishableKey)?.[1];
    if(!mode||!secretKey.startsWith("sk_"+mode+"_")){setError("Use a publishable and a secret key from the same Moyasar environment.");return;}
    form.reset();
    void act("connect",{publishableKey,secretKey});
  }
  return <section className={s.panel}><h2>Moyasar payment gateway</h2>
    <p className={s.intro}>Connect your stall’s Moyasar account. Use test keys for a trial without taking real payments.</p>
    {error&&<p className={s.alert} role="alert">{error} {!data&&<button onClick={()=>{setError("");setRetry(n=>n+1);}}>Try again</button>}</p>}
    {notice&&<p role="status">{notice}</p>}
    {!data&&!error&&<p role="status">Loading Moyasar settings…</p>}
    {data&&(data.configured?<><p>{data.connected?"Connected and verified":"Waiting for verification"} · {data.mode==="test"?"Test mode":"Live mode"}</p>
      {data.publishableKey&&<p><bdi>{data.publishableKey}</bdi></p>}
      {!data.connected&&<><div className={s.actions}>
        <button className={s.primary} disabled={busy} onClick={()=>void act("resume")}>Resume connection</button>
        <button className={s.secondary} disabled={busy} onClick={()=>void act("refresh")}>Check status</button>
        <button className={s.secondary} disabled={busy} onClick={()=>void act("resend")}>Resend code</button>
        <button className={s.secondary} disabled={busy} onClick={()=>void act("code")}>Show verification code</button></div>
        {code&&<p>Verification code: <code>{code.code}</code></p>}</>}
      </>:<form className={s.form} onSubmit={connect}>
        <label>Publishable key<input name="pk" autoComplete="off" required maxLength={512} placeholder="pk_test_…" dir="ltr"/></label>
        <label>Secret key<input name="sk" type="password" autoComplete="off" required maxLength={512} placeholder="sk_test_…" dir="ltr"/></label>
        <button className={s.primary} disabled={busy}>{busy?"Connecting…":"Connect Moyasar"}</button>
      </form>)}
  </section>;
}
