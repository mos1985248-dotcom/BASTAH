"use client";

import { useEffect, useState } from "react";
import { useCurrentUser } from "@/app/providers";
import { ApiError } from "@/lib/api-client";
import { englishSignInHref } from "@/lib/i18n/english-account";
import s from "@/app/en/english.module.css";

type RequestDetail = {
  ticket: { ticketNumber:string; status:string };
  messages: {id:string;content:string;createdAt:string;user:{role:string}|null}[];
};
const status:Record<string,string>={OPEN:"Open",IN_PROGRESS:"In progress",RESOLVED:"Resolved",CLOSED:"Closed"};
const date = new Intl.DateTimeFormat("en-GB",{ dateStyle:"medium", timeZone:"Asia/Riyadh" });

export default function EnglishOwnedRequest({ id }:{ id:string }) {
  const { user,loading,error:sessionError,refresh } = useCurrentUser();
  const [notice,setNotice] = useState("");
  const [retry,setRetry] = useState(0);
  const [result,setResult] = useState<{forUser:string;id:string;data:RequestDetail}|null>(null);
  const userId=user?.id;
  useEffect(()=>{
    if (!userId) return;
    let active=true;
    setNotice("");
    const abort=new AbortController();
    fetch("/api/support/tickets/"+encodeURIComponent(id)+"/messages",{signal:abort.signal,cache:"no-store"})
      .then(async res=>{
        if (!res.ok) throw new ApiError("Unable to open support request",res.status);
        return res.json() as Promise<RequestDetail>;
      })
      .then(data=>{if(active)setResult({forUser:userId,id,data});})
      .catch(error=>{if(active)setNotice(error instanceof ApiError && error.status===404 ? "This support request isn’t available." : "We couldn’t load the request. Try again.");});
    return ()=>{active=false;abort.abort();};
  },[id,userId,retry]);
  const accessible = result?.forUser===userId && result?.id===id ? result.data : null;
  return <article className={s.article}>
    <a href="/en/support">Help centre</a>
    <h1>Support request</h1>
    {loading ? <p role="status">Checking account…</p>
      : sessionError ? <p role="alert">We couldn’t check your session. <button type="button" onClick={()=>void refresh()}>Try again</button></p>
      : !user ? <a href={englishSignInHref("/en/support/requests/"+encodeURIComponent(id))}>Sign in to view your request</a>
      : notice ? <p role="alert">{notice} <button type="button" onClick={()=>setRetry(n=>n+1)}>Reload</button></p>
      : !accessible ? <p role="status">Loading request…</p>
      : <><p><bdi>{accessible.ticket.ticketNumber}</bdi> · {status[accessible.ticket.status] ?? "Status unavailable"}</p>
        <ol>{accessible.messages.map(message=><li key={message.id}>
          <strong>{message.user?.role==="ADMIN"||message.user?.role==="SUPER_ADMIN" ? "Bastah Mart support" : "You"}</strong> · <time dateTime={message.createdAt}>{date.format(new Date(message.createdAt))}</time>
          <p dir="auto" style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{message.content}</p>
        </li>)}</ol></>}
  </article>;
}
