"use client";

import { useEffect,useState } from "react";
import { useCurrentUser } from "@/app/providers";
import { api } from "@/lib/api-client";
import { displayStoreName } from "@/lib/i18n/store-name-en";
import { sar } from "@/lib/i18n/catalog-en";
import s from "@/app/en/seller/seller.module.css";

type Stats={totalSales:{value:number};totalOrders:{value:number};totalProducts:{value:number}};
type Store={nameAr:string;nameEn:string|null;subscription:{status:string}|null};

export default function EnglishSellerOverview(){
  const {user}=useCurrentUser();
  const store=user?.store;
  const storeId=store?.id;
  const [data,setData]=useState<{id:string;stats?:Stats;profile?:Store;failed:boolean}|null>(null);
  const [retry,setRetry]=useState(0);
  useEffect(()=>{
    if(!storeId)return;
    let active=true;
    void Promise.allSettled([
      api.get<Stats>("/api/dashboard/summary"),
      api.get<{store:Store}>("/api/dashboard/store"),
    ]).then(([stats,profile])=>{
      if(active)setData({id:storeId,stats:stats.status==="fulfilled"?stats.value:undefined,profile:profile.status==="fulfilled"?profile.value.store:undefined,failed:stats.status==="rejected"||profile.status==="rejected"});
    });
    return ()=>{active=false;};
  },[storeId,retry]);

  if(!store)return <section className={s.panel}><h1 className={s.heading}>Start selling on Bastah Mart</h1>
    <p className={s.intro}>Open your stall, add your first product, then see how shoppers will find it in the souk.</p>
    <a className={s.primary} href="/en/seller/create-stall">Open your stall</a>
  </section>;
  const current=data?.id===store.id?data:null;
  const stats=current?.stats;
  const profile=current?.profile;
  const canView=store.status==="ACTIVE"&&profile?.subscription&&["ACTIVE","TRIAL","GRACE_PERIOD"].includes(profile.subscription.status);
  return <>
    <section className={s.panel}>
      <h1 className={s.heading}>Seller dashboard</h1>
      <p className={s.intro}>{profile?<bdi>{displayStoreName(profile)}</bdi>:"Manage your stall from here."}</p>
      {!current&&<p role="status">Loading your overview…</p>}
      {current?.failed&&<p role="alert" className={s.alert}>Some stall information couldn’t be loaded. <button type="button" onClick={()=>setRetry(value=>value+1)}>Try again</button></p>}
      {stats&&<dl className={s.metrics}>
        <div><dt>Sales this month</dt><dd>{sar(stats.totalSales.value)}</dd></div>
        <div><dt>Orders</dt><dd>{stats.totalOrders.value}</dd></div>
        <div><dt>Products</dt><dd>{stats.totalProducts.value}</dd></div>
      </dl>}
      {stats?.totalProducts.value === 0 && <p className={s.intro}>Your stall is open. Add your first product, then preview your stall in the souk.</p>}
      <div className={s.actions}><a className={s.primary} href="/en/seller/products/new">{stats?.totalProducts.value === 0 ? "Add your first product" : "Add a product"}</a><a className={s.secondary} href="/en/seller/products">View products</a>
        {canView&&<a className={s.secondary} href={"/en/store/"+encodeURIComponent(store.slug)}>View your public stall</a>}
      </div>
    </section>
    <section className={s.panel} aria-label="Other seller tools">
      <p className={s.intro}>Use the menu to manage orders, shipping, billing and stall settings in English. The full Arabic workspace remains available for tools such as marketing and Daftari.</p>
      <a className={s.secondary} href="/dashboard" lang="en">Open the dashboard in Arabic</a>
    </section>
  </>;
}
