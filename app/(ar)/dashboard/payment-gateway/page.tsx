"use client";
import {useEffect,useState} from "react";
import {api,ApiError} from "@/lib/api-client";
import {uiVars} from "@/components/ui/vars";
import LoadingState from "@/components/dashboard/ui/LoadingState";
import ErrorState from "@/components/dashboard/ui/ErrorState";
import PaymentGatewayForm,{type GatewayStatus} from "@/components/dashboard/payment-gateway/PaymentGatewayForm";
import PaymentGatewayStatus from "@/components/dashboard/payment-gateway/PaymentGatewayStatus";
import s from "@/components/dashboard/forms.module.css";
export default function PaymentGatewayPage(){
 const [status,setStatus]=useState<GatewayStatus|null>(null),[error,setError]=useState("");
 const load=()=>{setError("");api.get<GatewayStatus>("/api/stores/payment-gateway").then(setStatus).catch(e=>setError(e instanceof ApiError?e.message:"تعذّر تحميل حالة ميسر"));};
 useEffect(load,[]);
 return <div className={s.page} style={uiVars}><div className={s.head}><div><h1 className={s.title}>بوابة الدفع</h1><p className={s.sub}>استقبل المدفوعات في حساب ميسر الخاص ببسطتك.</p></div></div>
 {error?<ErrorState message={error} onRetry={load}/>:!status?<LoadingState label="جارٍ تحميل بوابة الدفع…"/>:<div className={s.layoutEq}>
 {status.configured?<PaymentGatewayStatus status={status} onChange={setStatus}/>:<PaymentGatewayForm onConnected={setStatus}/>}
 <section className={s.panel}><div className={s.panelHead}><h2 className={s.panelTitle}>كيف تعمل البوابة؟</h2></div><div className={s.panelBody}><p className={s.note}>الدفع عبر صفحة ميسر المستضافة. لا نخزّن بيانات بطاقات العملاء.</p><ol className={s.help} style={{paddingInlineStart:20,lineHeight:2.2}}><li>أدخل المفتاحين من نفس بيئة ميسر.</li><li>اضغط ربط ميسر ليُنشأ الإشعار تلقائيًا.</li><li>بعد ظهور متصل وموثّق، اختبر الدفع.</li></ol></div></section>
 </div>}</div>;
}
