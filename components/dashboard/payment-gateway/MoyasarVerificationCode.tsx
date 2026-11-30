"use client";
import {useState,useEffect} from "react";
import { api,ApiError } from "@/lib/api-client";
import s from "../forms.module.css";
export default function MoyasarVerificationCode({endpoint}:{endpoint:string}){
  const [record,setRecord]=useState<{code:string;expiresAt:string}|null>(null);
  const [message,setMessage]=useState("");
  const [busy,setBusy]=useState(false);
  useEffect(()=>{if(!record)return;const timer=setTimeout(()=>{setRecord(null);setMessage("انتهت صلاحية الرمز. اطلب رمزًا جديدًا من ميسر.");},Math.max(0,Date.parse(record.expiresAt)-Date.now()));return()=>clearTimeout(timer);},[record]);
  async function load(){
    setBusy(true);setRecord(null);setMessage("");
    try{
      const result=await api.get<{verification:{code:string;expiresAt:string}|null}>(endpoint);
      if(result.verification && Date.parse(result.verification.expiresAt)>Date.now()) setRecord(result.verification);
      else setMessage("لا يوجد رمز صالح. تحقق من حالة الرابط في ميسر، أو أعد إرسال الرمز وتأكد من تطابق السر والرابط.");
    }catch(err){setMessage(err instanceof ApiError?err.message:"تعذّر قراءة الرمز");}finally{setBusy(false);}
  }
  return <div className={s.formBox}>
    <strong>رمز توثيق ميسر</strong>
    <p className={s.help}>إذا لم ينجح التوثيق التلقائي، أعد إرسال الرمز من ميسر ثم اضغط عرض الرمز هنا.</p>
    <button type="button" className={s.btnSm} disabled={busy} onClick={load}>{busy?"جارٍ التحقق…":"عرض رمز التحقق"}</button>
    {record&&<div className={s.inline}><code dir="ltr" style={{fontSize:24,letterSpacing:4}}>{record.code}</code><button type="button" className={s.btnSm} onClick={()=>navigator.clipboard?.writeText(record.code)}>نسخ</button></div>}
    {message&&<p role="status" className={s.help}>{message}</p>}
  </div>;
}
