"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useCurrentUser } from "@/app/providers";
import { api } from "@/lib/api-client";
import { englishSignInHref } from "@/lib/i18n/english-account";
import { sellerBillingPath, sellerCreatePath, sellerPlan, sellerPlanHref } from "@/lib/i18n/english-seller-start";
import s from "@/app/en/seller/seller.module.css";

const sellerSections = [
  ["Products","products"],["Orders","orders"],["Shipping","shipping"],["Billing","billing"],["Settings","settings"],
] as const;

export default function EnglishSellerWorkspace({children}:{children:React.ReactNode}) {
  const path = usePathname();
  const router = useRouter();
  const {user,loading,error,refresh}=useCurrentUser();
  const sellerId = user?.role === "SELLER" ? user.id : null;
  const [terms,setTerms]=useState<{ id:string; allowed:boolean; failed?:boolean } | null>(null);
  const [retry,setRetry]=useState(0);
  const allowed = !!sellerId && terms?.id === sellerId && terms.allowed;
  useEffect(()=>{
    if(!sellerId)return;
    let active=true;
    api.get<{acceptedAt:string|null}>("/api/auth/terms")
      .then(record=>{if(active)setTerms({id:sellerId,allowed:!!record.acceptedAt});})
      .catch(()=>{if(active)setTerms({id:sellerId,allowed:false,failed:true});});
    return ()=>{active=false;};
  },[sellerId,retry]);
  useEffect(()=>{
    if(loading||error)return;
    const params = new URLSearchParams(window.location.search);
    const selectedPlan = path === sellerBillingPath || path === sellerCreatePath ? sellerPlan(params.get("plan")) : null;
    const invoiceId = path === "/en/seller/billing/return" ? params.get("invoiceId") : null;
    const returnPath = selectedPlan ? sellerPlanHref(path === sellerBillingPath ? sellerBillingPath : sellerCreatePath, selectedPlan)
      : invoiceId && /^c[a-z0-9]{8,31}$/.test(invoiceId) ? path+"?invoiceId="+encodeURIComponent(invoiceId) : path;
    if(!user){router.replace(englishSignInHref(returnPath));return;}
    if(!sellerId||terms?.id!==sellerId||terms.failed)return;
    if(!allowed){router.replace("/en/account/terms?redirect="+encodeURIComponent(returnPath));return;}
    if(user.store&&path===sellerCreatePath)router.replace(selectedPlan && selectedPlan !== "FREE" ? sellerPlanHref(sellerBillingPath, selectedPlan) : "/en/seller");
    else if(!user.store&&path!=="/en/seller"&&path!==sellerCreatePath)router.replace(sellerPlanHref(sellerCreatePath, selectedPlan));
  },[user,loading,error,path,router,sellerId,terms,allowed]);

  const scopeReady = allowed && !!user && (path === "/en/seller" ||
    (path === "/en/seller/create-stall" ? !user.store : !!user.store));
  return <div className={s.workspace}>
    <header className={s.bar}>
      <a className={s.brand} href="/en/seller"><Image src="/images/logo-icon.png" width={38} height={38} alt="" /> <span>Bastah Mart <small>Seller workspace</small></span></a>
      <a href="/en" className={s.marketLink}>Back to the souk</a>
    </header>
    <div className={s.frame}>
      {sellerId && allowed && <nav className={s.nav} aria-label="Seller navigation">
        <a href="/en/seller" aria-current={path==="/en/seller"?"page":undefined}>Overview</a>
        {user?.store&&sellerSections.map(([label,segment])=>{
          const href="/en/seller/"+segment;
          return <a key={segment} href={href} aria-current={path===href||path.startsWith(href+"/")?"page":undefined}>{label}</a>;
        })}
        <a href="/en/account">My account</a>
      </nav>}
      {error ? <section className={s.panel}><p role="alert">We couldn’t check your session.</p><button className={s.secondary} onClick={()=>void refresh()}>Try again</button></section>
       : !loading&&user&&!sellerId ? <section className={s.panel}><h1 className={s.heading}>Seller account needed</h1><p className={s.intro}>This workspace is for seller accounts. Sign out and sign in with your seller account to continue.</p><a className={s.primary} href="/en/account">Go to my account</a></section>
       : sellerId&&terms?.id===sellerId&&terms.failed ? <section className={s.panel}><p role="alert">We couldn’t check your terms acceptance.</p><button className={s.secondary} onClick={()=>{setTerms(null);setRetry(value=>value+1);}}>Try again</button></section>
       : scopeReady ? children
       : <p role="status" className={s.panel}>Opening your seller workspace…</p>}
    </div>
  </div>;
}
