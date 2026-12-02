"use client";
import { useState } from "react";
import { api } from "@/lib/api-client";
import s from "../english.module.css";
export default function Page(){const [email,setEmail]=useState(""),[sent,setSent]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(false);
 return <article className={s.article}><h1>Reset your password</h1>{sent?<p role="status">If your email is registered, you will receive a recovery link. The link currently opens the original Arabic password reset page.</p>:<form className={s.purchase} onSubmit={async e=>{e.preventDefault();if(busy)return;setBusy(true);setError(false);try{await api.post("/api/auth/reset-password",{email});setSent(true)}catch{setError(true)}finally{setBusy(false)}}}><label>Email address<input required type="email" value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email"/></label>{error&&<p role="alert">Unable to request a reset now. Try again later.</p>}<button disabled={busy}>{busy?"Sending…":"Send recovery link"}</button></form>}<a href="/en/login">Back to sign in</a></article>}
