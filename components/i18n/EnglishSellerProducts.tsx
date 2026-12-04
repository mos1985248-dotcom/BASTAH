"use client";

import { useEffect,useState } from "react";
import { api } from "@/lib/api-client";
import { useCurrentUser } from "@/app/providers";
import { displayName,sar } from "@/lib/i18n/catalog-en";
import s from "@/app/en/seller/seller.module.css";

type Product={id:string;nameAr:string;nameEn?:string|null;price:number;quantity:number;status:string};
const labels:Record<string,string>={DRAFT:"Draft",ACTIVE:"Published",ARCHIVED:"Archived",INACTIVE:"Inactive",OUT_OF_STOCK:"Out of stock"};

export default function EnglishSellerProducts(){
  const {user}=useCurrentUser();
  const storeId=user?.store?.id;
  const [data,setData]=useState<{storeId:string;products:Product[];failed:boolean}|null>(null);
  const [retry,setRetry]=useState(0);
  useEffect(()=>{
    if(!storeId)return;
    let active=true;
    api.get<{products:Product[]}>("/api/products?view=seller")
      .then(({products})=>{if(active)setData({storeId,products,failed:false});})
      .catch(()=>{if(active)setData({storeId,products:[],failed:true});});
    return ()=>{active=false;};
  },[storeId,retry]);
  const result=data?.storeId===storeId?data:null;
  return <section className={s.panel}>
    <h1 className={s.heading}>Your products</h1>
    <p className={s.intro}>See what’s published and what’s still a draft.</p>
    <a className={s.primary} href="/en/seller/products/new">Add a product</a>
    {!result?<p role="status">Loading your products…</p>:result.failed?<p role="alert" className={s.alert}>We couldn’t load your products. <button type="button" onClick={()=>{setData(null);setRetry(value=>value+1);}}>Try again</button></p>:!result.products.length?<p>No products yet.</p>:
      <ul className={s.inventory}>{result.products.map(product=><li key={product.id}>
        <div><strong><bdi>{displayName(product)}</bdi></strong><p>{sar(product.price)} · {product.quantity} in stock · {labels[product.status]??"Not available"}</p></div>
        {product.status==="ACTIVE"&&<a className={s.secondary} href={"/en/products/"+encodeURIComponent(product.id)}>View public listing</a>}
      </li>)}</ul>}
  </section>;
}
