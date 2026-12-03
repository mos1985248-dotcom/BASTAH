"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useCurrentUser } from "@/app/providers";
import { api } from "@/lib/api-client";
import { englishSignInHref } from "@/lib/i18n/english-account";
import s from "@/app/en/seller/seller.module.css";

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
    if(!user){router.replace(englishSignInHref(path));return;}
    if(!sellerId||terms?.id!==sellerId||terms.failed)return;
    if(!allowed){router.replace("/en/account/terms?redirect="+encodeURIComponent(path));return;}
    if(user.store&&path==="/en/seller/create-stall")router.replace("/en/seller");
    else if(!user.store&&path.startsWith("/en/seller/products"))router.replace("/en/seller/create-stall");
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
        {user?.store&&<a href="/en/seller/products" aria-current={path.startsWith("/en/seller/products")?"page":undefined}>Products</a>}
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
