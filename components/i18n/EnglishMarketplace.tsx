"use client";
import { useEffect,useState } from "react";
import { api } from "@/lib/api-client";
import { displayCategory,displayCity } from "@/lib/i18n/catalog-en";
import { EnglishStoreCard,EnglishProductCard,type EnglishStore,type EnglishProduct } from "./EnglishMarketCards";
import MobileHeritageGate from "@/components/marketplace/MobileHeritageGate";
import DesktopHeritageGate from "@/components/marketplace/DesktopHeritageGate";
import s from "@/app/en/english.module.css";
type Category={slug:string;nameAr:string;nameEn?:string|null};
type Filters={view:"stores"|"products";search:string;category:string;city:string;sort:string};
export default function EnglishMarketplace({initial}:{initial:Filters}){
 const [filters,setFilters]=useState(initial),[search,setSearch]=useState(initial.search),[page,setPage]=useState(1),[pages,setPages]=useState(0);
 const [categories,setCategories]=useState<Category[]>([]),[cities,setCities]=useState<string[]>([]);
 const [stores,setStores]=useState<EnglishStore[]>([]),[products,setProducts]=useState<EnglishProduct[]>([]);
 const [loading,setLoading]=useState(true),[error,setError]=useState(false),[retry,setRetry]=useState(0);
 const change=(patch:Partial<Filters>)=>{setPage(1);setFilters(prev=>({...prev,...patch}));};
 useEffect(()=>{let alive=true;api.get<{categories:Category[]}>("/api/categories").then(r=>{if(alive)setCategories(r.categories)}).catch(()=>{});api.get<{cities:string[]}>("/api/stores/cities").then(r=>{if(alive)setCities(r.cities)}).catch(()=>{});return()=>{alive=false}},[]);
 useEffect(()=>{let alive=true;setLoading(true);setError(false);
 const query=new URLSearchParams({page:String(page),limit:"20"});
 for(const key of ["search","category","city"] as const){if(filters[key])query.set(key,filters[key]);}
 if(filters.view==="products")query.set("sort",filters.sort);
 api.get<{stores?:EnglishStore[];products?:EnglishProduct[];pagination:{pages:number}}>("/api/"+filters.view+"?"+query).then(r=>{if(alive){setStores(r.stores??[]);setProducts(r.products??[]);setPages(r.pagination.pages);}}).catch(()=>{if(alive)setError(true)}).finally(()=>{if(alive)setLoading(false)});return()=>{alive=false};
 },[filters,page,retry]);
 const count=filters.view==="stores"?stores.length:products.length;
 return <div className={s.wrap}><section className={s.section}><div className={s.heading}><h1>The Heritage Souk</h1><p>Discover Saudi artisans and family businesses.</p></div><div className={s.filters}>
 <div className={s.actions}><button type="button" aria-pressed={filters.view==="stores"} onClick={()=>change({view:"stores"})}>Stalls</button><button type="button" aria-pressed={filters.view==="products"} onClick={()=>change({view:"products"})}>Products</button></div>
 <form className={s.searchForm} onSubmit={e=>{e.preventDefault();change({search:search.trim()})}}><label>Search the souk<input type="search" maxLength={100} value={search} onChange={e=>setSearch(e.target.value)} placeholder="Dates, honey, gifts…"/></label><button type="submit">Search</button></form>
 <label>Category<select value={filters.category} onChange={e=>change({category:e.target.value})}><option value="">All categories</option>{categories.map(c=><option key={c.slug} value={c.slug}>{displayCategory(c)}</option>)}</select></label>
 <label>City<select value={filters.city} onChange={e=>change({city:e.target.value})}><option value="">All cities</option>{cities.map(c=><option key={c} value={c}>{displayCity(c)}</option>)}</select></label>
 {filters.view==="products"&&<label>Sort by<select value={filters.sort} onChange={e=>change({sort:e.target.value})}><option value="popular">Popular</option><option value="newest">Newest</option><option value="price_asc">Price: low to high</option><option value="price_desc">Price: high to low</option><option value="rating">Rating</option></select></label>}
 </div>
 {filters.view==="stores"&&<div className={s.gateReuse} dir="rtl"><MobileHeritageGate welcome="Welcome to our Souk"/><DesktopHeritageGate welcome="Welcome to our Souk"/></div>}
 {loading?<p role="status">{filters.view==="stores"?"Loading local stalls…":"Loading products…"}</p>:error?<p role="alert">Unable to load results. <button onClick={()=>setRetry(n=>n+1)}>Try again</button></p>:count===0?<p>No matching results.</p>:<div className={filters.view==="stores"?s.grid:s.ticketGrid}>{filters.view==="stores"?stores.map(store=><EnglishStoreCard key={store.id} store={store}/>):products.map(product=><EnglishProductCard key={product.id} product={product}/>)}</div>}
 {!loading&&!error&&pages>1&&<div className={s.pagination}><button disabled={page===1} onClick={()=>setPage(p=>p-1)}>Previous</button><span>Page {page} of {pages}</span><button disabled={page>=pages} onClick={()=>setPage(p=>p+1)}>Next</button></div>}
 <p className={s.note}>Merchant content is shown in English when an approved translation exists, otherwise in its original language. Delivery depends on each stall’s coverage.</p></section></div>;
}
