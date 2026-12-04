"use client";
import { useEffect,useState } from "react";
import { api } from "@/lib/api-client";
import { EnglishProductCard,type EnglishProduct } from "./EnglishMarketCards";
import s from "@/app/en/english.module.css";
export default function EnglishStoreProducts({storeId}:{storeId:string}){
 const [products,setProducts]=useState<EnglishProduct[]>([]),[page,setPage]=useState(1),[pages,setPages]=useState(0),[loading,setLoading]=useState(true),[error,setError]=useState(false),[retry,setRetry]=useState(0);
 useEffect(()=>{let live=true;setLoading(true);setError(false);api.get<{products:EnglishProduct[];pagination:{pages:number}}>("/api/products?storeId="+encodeURIComponent(storeId)+"&locale=en&limit=20&page="+page).then(r=>{if(live){setProducts(r.products);setPages(r.pagination.pages)}}).catch(()=>{if(live)setError(true)}).finally(()=>{if(live)setLoading(false)});return()=>{live=false}},[storeId,page,retry]);
 return <section className={s.section}><h2>Products from this stall</h2>{loading?<p role="status">Loading products…</p>:error?<p role="alert">Unable to load products. <button onClick={()=>setRetry(n=>n+1)}>Try again</button></p>:products.length?<div className={s.ticketGrid}>{products.map(p=><EnglishProductCard key={p.id} product={p}/>)}</div>:<p>No products available.</p>}{!loading&&!error&&pages>1&&<div className={s.pagination}><button disabled={page===1} onClick={()=>setPage(p=>p-1)}>Previous</button><span>Page {page} of {pages}</span><button disabled={page>=pages} onClick={()=>setPage(p=>p+1)}>Next</button></div>}</section>
}
