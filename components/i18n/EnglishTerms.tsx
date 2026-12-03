"use client";
import { useCallback,useEffect,useState } from "react";
import { useSearchParams } from "next/navigation";
import { useCurrentUser } from "@/app/providers";
import { api } from "@/lib/api-client";
import { englishAccountPath,englishSignInHref } from "@/lib/i18n/english-account";
import { safeRedirect } from "@/components/auth/finishLogin";
import s from "@/app/en/english.module.css";
type Acceptance={version:string;acceptedAt:string|null};
export default function EnglishTerms(){
 const {user,loading}=useCurrentUser(),params=useSearchParams();
 const redirect=safeRedirect(params.get("redirect"));
 const termsPath=englishAccountPath+"/terms"+(redirect?"?redirect="+encodeURIComponent(redirect):"");
 const next=redirect||(user?.role==="SELLER"?"/dashboard":englishAccountPath);
 const [record,setRecord]=useState<Acceptance|null>(null),[checked,setChecked]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(false);
 const load=useCallback(async()=>{setError(false);setRecord(null);setChecked(false);try{setRecord(await api.get<Acceptance>("/api/auth/terms"))}catch{setError(true)}},[]);
 useEffect(()=>{if(user?.id)void load()},[user?.id,load]);
 async function save(){if(!record||!checked||busy)return;setBusy(true);setError(false);try{setRecord(await api.post<Acceptance>("/api/auth/terms",{version:record.version,accepted:true}))}catch{setError(true)}finally{setBusy(false)}}
 return <article className={s.article}><h1>Terms and privacy</h1><p>Review the <a href="/en/terms" target="_blank" rel="noopener noreferrer">terms and conditions</a> and <a href="/en/privacy" target="_blank" rel="noopener noreferrer">privacy policy</a>.</p>{loading?<p>Checking account…</p>:!user?<a className={s.cta} href={englishSignInHref(termsPath)}>Sign in</a>:record?<div className={s.purchase}><p>Version: {record.version}</p>{record.acceptedAt?<><p role="status">Your acceptance of the current version is recorded.</p><a className={s.cta} href={next}>{next==="/dashboard"?"Continue to seller dashboard (Arabic)":"Continue"}</a></>:<><label className={s.choice}><input type="checkbox" checked={checked} onChange={e=>setChecked(e.target.checked)}/>I have read and agree to the terms and privacy policy.</label><button disabled={!checked||busy} onClick={()=>void save()}>{busy?"Saving…":"Confirm acceptance"}</button></>}</div>:error?<button onClick={()=>void load()}>Retry</button>:<p>Loading acceptance…</p>}{error&&<p role="alert">Unable to read or save acceptance. Try again.</p>}</article>
}
