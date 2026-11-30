"use client";
import {useState} from "react";
import {api,ApiError} from "@/lib/api-client";
import s from "../forms.module.css";
export default function PaymentGatewayForm({onConnected}:{onConnected:(result:GatewayStatus)=>void}){
 const [publishableKey,setPk]=useState(""),[secretKey,setSk]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const valid=/^pk_(test|live)_/.test(publishableKey.trim())&&/^sk_(test|live)_/.test(secretKey.trim())&&publishableKey.trim().split("_")[1]===secretKey.trim().split("_")[1];
 async function connect(){
  setBusy(true);setError("");
  try{const result=await api.post<GatewayStatus>("/api/stores/payment-gateway",{publishableKey,secretKey});setPk("");setSk("");onConnected(result);}
  catch(err){setError(err instanceof ApiError?err.message:"تعذّر الربط");}finally{setBusy(false);}
 }
 return <section className={s.panel}><div className={s.panelHead}><div><h2 className={s.panelTitle}>ربط حساب ميسر</h2><p className={s.panelSub}>مفتاحان فقط — نُنشئ الإشعار ونوثّقه تلقائيًا.</p></div></div><div className={s.panelBody}>
 <label className={s.fieldWrap}><span className={s.fieldLabel}>المفتاح العلني</span><input className={s.field} dir="ltr" autoComplete="off" placeholder="pk_test_..." value={publishableKey} onChange={e=>setPk(e.target.value)}/></label>
 <label className={s.fieldWrap}><span className={s.fieldLabel}>المفتاح السري</span><input className={s.field} dir="ltr" type="password" autoComplete="off" placeholder="sk_test_..." value={secretKey} onChange={e=>setSk(e.target.value)}/></label>
 {error&&<p role="alert" className={s.err}>{error}</p>}
 <button className={s.cta} type="button" disabled={!valid||busy} onClick={connect}>{busy?"جارٍ الربط والتوثيق…":"ربط ميسر"}</button>
 <p className={s.help}>استخدم مفاتيح الاختبار معًا لاختبار الدفع دون تحصيل حقيقي. لا تحتاج إلى إعداد Webhook يدويًا.</p>
 </div></section>;
}
export interface GatewayStatus{connected:boolean;pending:boolean;configured:boolean;hasHook:boolean;publishableKey:string|null;connectedAt:string|null;mode:"test"|"live";message?:string}
