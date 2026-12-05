"use client";

import { useRef, useState, type FormEvent } from "react";
import { api, ApiError } from "@/lib/api-client";
import { uiVars } from "@/components/ui/vars";
import s from "./support-tracker.module.css";

type Ticket = { ticketNumber: string; status: string; messages: {content:string;createdAt:string}[] };
const statuses: Record<string,[string,string]> = {OPEN:["مفتوحة","Open"],IN_PROGRESS:["قيد المتابعة","In progress"],RESOLVED:["تمت المعالجة","Resolved"],CLOSED:["مغلقة","Closed"]};

export default function SupportTracker({ english, initialReference = "", emailAvailable }: {
  english: boolean; initialReference?: string; emailAvailable: boolean;
}) {
  const tr = (ar:string,en:string) => english ? en : ar;
  const [reference,setReference] = useState(initialReference);
  const [channel,setChannel] = useState<"email"|"phone">("email");
  const [contact,setContact] = useState("");
  const [code,setCode] = useState("");
  const [challenge,setChallenge] = useState("");
  const [ticket,setTicket] = useState<Ticket|null>(null);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const flight = useRef(false);
  const support = english ? "/en/support" : "/support";

  function reset() { setTicket(null); setChallenge(""); setCode(""); setError(""); }
  function resetAll() { reset(); setReference(""); setContact(""); }
  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (flight.current || !emailAvailable || channel === "phone") return;
    flight.current=true;setBusy(true);setError("");
    try {
      if (challenge) {
        const normalized = code.replace(/[٠-٩۰-۹]/g, n => String(n.charCodeAt(0) - (n >= "۰" ? 0x06F0 : 0x0660)));
        const data = await api.post<{ticket:Ticket}>("/api/public/support/track",{action:"verify",challenge,code:normalized});
        setTicket(data.ticket);setChallenge("");setCode("");
      } else {
        const data = await api.post<{challenge:string}>("/api/public/support/track",{action:"start",reference,channel,contact,locale:english?"en":"ar"});
        setChallenge(data.challenge);
      }
    } catch (cause) {
      const status = cause instanceof ApiError ? cause.status : 0;
      setError(status === 429 ? tr("تم بلوغ حد المحاولات. يمكن المحاولة لاحقًا.","Too many attempts. Try again later.")
        : status === 400 ? (challenge ? tr("الرمز غير صالح أو انتهت صلاحيته. يمكن طلب رمز جديد.","That code is invalid or expired. You can request a new one.") : tr("يرجى مراجعة رقم التذكرة والبريد.","Check the ticket reference and email address."))
        : tr("التحقق غير متاح الآن. يمكن العودة إلى صفحة الدعم.","Verification is unavailable right now. Return to the support page for help."));
    } finally { flight.current=false;setBusy(false); }
  }

  return <main className={s.wrap} style={uiVars} dir={english?"ltr":"rtl"}>
    <a href={support}>{tr("مركز المساعدة","Help centre")}</a>
    <h1>{tr("متابعة طلب دعم","Track a support request")}</h1>
    <p>{tr("تُعرض الردود بعد التحقق من ملكية وسيلة التواصل المسجّلة في الطلب.","Replies are shown only after verifying the contact method recorded on the request.")}</p>
    {!emailAvailable ? <p role="status">{tr("المتابعة الآلية للزائر غير مفعّلة حاليًا. يمكن الرجوع إلى مركز المساعدة.","Automatic guest tracking is not enabled yet. Return to the help centre for assistance.")}</p>
      : ticket ? <section className={s.panel} aria-label={tr("تفاصيل طلب الدعم","Support request details")}>
        <h2><bdi>{ticket.ticketNumber}</bdi></h2>
        <p>{statuses[ticket.status]?.[english?1:0] ?? tr("طلب دعم","Support request")}</p>
        <ul className={s.messages}>{ticket.messages.map(({content,createdAt},index)=><li key={index}>
          <time dateTime={createdAt}>{new Intl.DateTimeFormat(english?"en-GB":"ar-SA",{calendar:"gregory",numberingSystem:"latn",dateStyle:"medium",timeZone:"Asia/Riyadh"}).format(new Date(createdAt))}</time>
          <p dir="auto">{content}</p>
        </li>)}</ul>
        <button type="button" onClick={resetAll}>{tr("متابعة طلب آخر","Track another request")}</button>
      </section> : <form className={s.panel} onSubmit={submit} aria-busy={busy}>
        {challenge ? <>
          <p role="status">{tr("إذا تطابقت البيانات، يصل رمز إلى البريد المسجّل. لا تشارك الرمز مع أحد.","If the details match, a code will be sent to the recorded email. Do not share the code.")}</p>
          <label>{tr("رمز التحقق","Verification code")}<input autoComplete="one-time-code" inputMode="numeric" dir="ltr"
            maxLength={6} minLength={6} required disabled={busy} value={code} onChange={e=>setCode(e.target.value)} /></label>
          <button type="submit" disabled={busy}>{tr("التحقق وعرض الطلب","Verify and view request")}</button>
          <button type="button" disabled={busy} onClick={reset}>{tr("طلب رمز جديد","Request a new code")}</button>
        </> : <>
          <label>{tr("رقم التذكرة","Ticket reference")}<input dir="ltr" maxLength={40} required disabled={busy}
            value={reference} onChange={e=>setReference(e.target.value)} /></label>
          <label>{tr("وسيلة الرد المسجّلة","Contact method on the request")}<select value={channel} disabled={busy}
            onChange={e=>{setChannel(e.target.value==="phone"?"phone":"email");setContact("");setError("");}}>
            <option value="email">{tr("بريد إلكتروني","Email")}</option>
            <option value="phone">{tr("جوال","Mobile number")}</option>
          </select></label>
          {channel==="email" ? <>
            <label>{tr("البريد الإلكتروني","Email address")}<input type="email" autoComplete="email" dir="ltr" maxLength={254}
              required disabled={busy} value={contact} onChange={e=>setContact(e.target.value)} /></label>
            <button type="submit" disabled={busy}>{tr("طلب رمز التحقق","Request verification code")}</button>
          </> : <p role="status">{tr("التحقق بالجوال غير مفعّل حاليًا. يمكن متابعة الاستفسار من مركز المساعدة.","Mobile verification is not enabled yet. Visit the help centre for assistance.")}</p>}
        </>}
        {error && <p role="alert">{error}</p>}
      </form>}
    <p>{tr("للحسابات المسجّلة:","For signed-in accounts:")} <a href={english?"/en/account":"/dashboard/support"}>{tr("طلبات الدعم من الحساب","Support through your account")}</a></p>
  </main>;
}
