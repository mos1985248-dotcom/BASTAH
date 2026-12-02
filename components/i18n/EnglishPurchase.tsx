"use client";
import { useEffect,useState } from "react";
import { api } from "@/lib/api-client";
import { useProductPurchase } from "@/hooks/useProductPurchase";
import type { ProductDetail } from "@/components/product/types";
import GuestCheckoutForm from "@/components/product/GuestCheckoutForm";
import { displayName } from "@/lib/i18n/catalog-en";
import ProductTicketPrice from "@/components/product/ProductTicketPrice";
import ticket from "@/components/product/buy.module.css";
import s from "@/app/en/english.module.css";
export default function EnglishPurchase({id}:{id:string}){
 const [product,setProduct]=useState<ProductDetail|null>(null),[error,setError]=useState(false),[guest,setGuest]=useState(false);
 useEffect(()=>{let active=true;api.get<{product:ProductDetail}>("/api/products/"+encodeURIComponent(id)).then(d=>{if(active)setProduct(d.product)}).catch(()=>{if(active)setError(true)});return()=>{active=false}},[id]);
 const p=useProductPurchase(product,id,true);
 const guestEnabled=process.env.NEXT_PUBLIC_GUEST_CHECKOUT_ENABLED==="true";
 if(error)return <p role="alert">This product is currently unavailable.</p>;
 if(!product)return <p role="status">Checking availability…</p>;
 const disabled=p.userLoading||p.maxQty<1||p.qty>p.maxQty||p.qty>99||p.addingToCart||p.checkingOut;
 return <div className={s.purchase} data-munira-clear><ProductTicketPrice price={p.effectivePrice} comparePrice={product.comparePrice} english />{product.variants.length>0&&<label>Product option<select value={p.selectedVariantId??""} onChange={e=>{p.setSelectedVariantId(e.target.value);setGuest(false)}}>{product.variants.map(v=><option key={v.id} value={v.id} disabled={v.quantity<1}>{displayName(v)}{v.quantity<1?" (out of stock)":""}</option>)}</select></label>}
 <p>{p.maxQty>0?"Available: "+p.maxQty:"Out of stock"}</p><label>Quantity<input type="number" min={1} max={Math.min(p.maxQty,99)} value={p.qty} disabled={p.maxQty<1} onChange={e=>{p.setQty(Math.max(1,Math.min(Number(e.target.value)||1,p.maxQty,99)));setGuest(false)}}/></label>
 <div className={s.actions}><button type="button" className={ticket.honeyButton} disabled={disabled} onClick={()=>void p.handleAddToCart()}>{p.addingToCart?"Adding…":p.addedToCart?"Added to cart":"Add to cart"}</button><button type="button" disabled={disabled} onClick={()=>{if(!p.user&&guestEnabled)setGuest(true);else void p.handleBuyNow()}}>Buy now</button><a href="/en/cart">View cart</a><button type="button" disabled={p.userLoading} aria-pressed={p.isFavorite} onClick={()=>void p.toggleFavorite()}>{p.isFavorite?"Remove from favourites":"Save to favourites"}</button></div>
 {p.checkoutError&&<p role="alert">{p.checkoutError}</p>}
 {guest&&!p.user&&guestEnabled&&p.maxQty>0&&<GuestCheckoutForm english key={id+":"+p.selectedVariantId+":"+p.qty} storeId={product.store.id} items={[{productId:id,variantId:p.selectedVariant?.id,quantity:p.qty,name:displayName(product)+(p.selectedVariant?" — "+displayName(p.selectedVariant):""),image:p.selectedVariant?.image??product.mainImage,maxQuantity:p.maxQty}]} redirectPath={"/en/products/"+id}/>}
 </div>
}
