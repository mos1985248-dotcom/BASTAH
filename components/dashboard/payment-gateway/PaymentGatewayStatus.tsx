"use client";
import {useEffect,useState} from "react";
import {api,ApiError} from "@/lib/api-client";
import StatusBadge from "@/components/dashboard/ui/StatusBadge";
import MoyasarVerificationCode from "./MoyasarVerificationCode";
import type {GatewayStatus} from "./PaymentGatewayForm";
import s from "../forms.module.css";
export default function PaymentGatewayStatus({status,onChange}:{status:GatewayStatus;onChange:(next:GatewayStatus)=>void}){
 const [busy,setBusy]=useState(false),[message,setMessage]=useState("");
 async function act(action:string){
   setBusy(true);setMessage("");
   try{onChange(await api.post<GatewayStatus>("/api/stores/payment-gateway",{action}));}
   catch(err){setMessage(err instanceof ApiError?err.message:"تعذّر استكمال الربط");}
   finally{setBusy(false);}
 }
 useEffect(()=>{
   if(!status.pending||status.connected)return;
   let stopped=false, attempts=0;
   let timer:ReturnType<typeof setTimeout>;
   const poll=async()=>{if(stopped)return;try{const next=await api.post<GatewayStatus>("/api/stores/payment-gateway",{action:"refresh"});if(!stopped&&next.connected){onChange(next);return;}}catch{/* manual refresh remains available */}if(!stopped&&++attempts<5)timer=setTimeout(poll,3000);};
   timer=setTimeout(poll,2500);
   return()=>{stopped=true;clearTimeout(timer);};
 },[status.pending,status.connected,onChange]);
 return <section className={s.panel}><div className={s.panelHead}><h2 className={s.panelTitle}>ميسر</h2><StatusBadge label={status.connected?"متصل وموثّق":"بانتظار التوثيق"} tone={status.connected?"ok":"warn"}/></div><div className={s.panelBody}>
 <p className={s.help}>{status.mode==="test"?"وضع الاختبار — لا تحصيل حقيقي":"وضع الإنتاج"}</p>
 <code dir="ltr" style={{overflowWrap:"anywhere"}}>{status.publishableKey}</code>
 {status.connected?<p className={s.note}>تم تأكيد توثيق الإشعار من ميسر.</p>:<>
 <p className={s.help}>{status.message??"استكمل الربط التلقائي دون إدخال سر الإشعار."}</p>
 <button type="button" className={s.cta} disabled={busy} onClick={()=>void act("resume")}>{busy?"جارٍ التحقق…":"استكمال الربط"}</button>
 <button type="button" className={s.btnSm} disabled={busy} onClick={()=>void act("refresh")}>تحقق من الحالة</button>
 <button type="button" className={s.btnSm} disabled={busy} onClick={()=>void act("resend")}>إعادة إرسال رمز التوثيق</button>
 <MoyasarVerificationCode endpoint="/api/stores/payment-gateway/verification-code"/>
 </>}
 {message&&<p role="alert" className={s.err}>{message}</p>}
 </div></section>;
}
