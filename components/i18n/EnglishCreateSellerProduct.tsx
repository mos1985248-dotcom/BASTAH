"use client";

import { useEffect,useRef,useState,type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useMarketCategories } from "@/components/categories/useMarketCategories";
import { api,ApiError } from "@/lib/api-client";
import { displayCategory } from "@/lib/i18n/catalog-en";
import { MAX_PRODUCT_IMAGES,uploadImagesSequentially,validateImageFile,type PendingImage } from "@/lib/upload-product-images";
import s from "@/app/en/seller/seller.module.css";

const productsPath="/en/seller/products";
type Saved={id:string;published:boolean};

export default function EnglishCreateSellerProduct(){
  const router=useRouter();
  const {categories,loading,error:categoryError,reload}=useMarketCategories();
  const [images,setImages]=useState<PendingImage[]>([]);
  const [saved,setSaved]=useState<Saved|null>(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [photoNotice,setPhotoNotice]=useState("");
  const [limit,setLimit]=useState(false);
  const lock=useRef(false);
  const currentImages=useRef(images);
  currentImages.current=images;
  useEffect(()=>()=>currentImages.current.forEach(img=>URL.revokeObjectURL(img.previewUrl)),[]);

  function pick(files:FileList|null){
    if(!files||lock.current)return;
    const additions:PendingImage[]=[];
    let notice="";
    for(const file of files){
      if(!file.size||validateImageFile(file)){notice="Choose a JPG, PNG or WebP photo up to 8 MB.";continue;}
      if(images.length+additions.length>=MAX_PRODUCT_IMAGES){notice="You can add up to eight photos.";break;}
      additions.push({id:crypto.randomUUID(),file,previewUrl:URL.createObjectURL(file)});
    }
    setImages(previous=>[...previous,...additions]);setPhotoNotice(notice);
  }

  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(lock.current)return;
    const data=new FormData(event.currentTarget);
    const get=(key:string)=>String(data.get(key)??"").trim();
    const publish=(event.nativeEvent as SubmitEvent).submitter?.getAttribute("value")==="publish";
    const name=get("productName"), arabic=get("arabicName"), categoryId=get("category"),
      price=Number(get("price")),quantity=Number(get("quantity")||0), description=get("description");
    setError("");setLimit(false);
    if(!saved){
      if(name.length<2){setError("Enter a product name of at least two characters.");return;}
      if(!Number.isFinite(price)||price<=0){setError("Enter a price greater than zero in Saudi riyals.");return;}
      if(!Number.isSafeInteger(quantity)||quantity<0||quantity>2147483647){setError("Enter a valid whole number for stock.");return;}
      if(publish&&!categories.some(category=>category.id===categoryId)){setError("Choose a marketplace category before publishing.");return;}
    }
    lock.current=true;setBusy(true);
    try{
      let current=saved;
      if(!current){
        const {product}=await api.post<{product:{id:string}}>("/api/products",{
          nameAr:arabic||name,nameEn:name,shortDescEn:description||undefined,
          price,quantity,categoryId:categoryId||undefined,status:publish?"ACTIVE":"DRAFT",
        });
        current={id:product.id,published:publish};setSaved(current);
      }
      if(images.length){
        const {uploadedIds,failure}=await uploadImagesSequentially(current.id,images);
        const uploaded=new Set(uploadedIds);
        for(const image of images)if(uploaded.has(image.id))URL.revokeObjectURL(image.previewUrl);
        setImages(previous=>previous.filter(image=>!uploaded.has(image.id)));
        if(failure){setError("Your product was saved, but a photo could not be uploaded. Retry the remaining photos or go to your products.");return;}
      }
      router.replace(productsPath);
    }catch(cause){
      const e=cause instanceof ApiError?cause:null;
      if((e?.details as {upgradeRequired?:boolean}|undefined)?.upgradeRequired){setLimit(true);setError("You’ve reached the product limit on your plan.");}
      else if(e?.status===401||e?.status===403)setError("You need an active seller account to save products.");
      else if(e?.status===400)setError("Check the product information and category, then try again.");
      else setError("We couldn’t confirm the save. Check your products before trying again.");
    }finally{lock.current=false;setBusy(false);}
  }
  return <section className={s.panel}>
    <h1 className={s.heading}>Add a product</h1>
    <p className={s.intro}>Save a private draft to finish later, or publish it to make it visible in your stall.</p>
    <form className={s.form} onSubmit={submit} aria-busy={busy}>
      <fieldset className={s.form} disabled={busy||!!saved}>
        <legend>Product details</legend>
        <label htmlFor="product-name">Product name (English)</label><input id="product-name" name="productName" required minLength={2} maxLength={150}/>
        <label htmlFor="arabic-product-name">Product name (Arabic, optional)</label><input id="arabic-product-name" name="arabicName" lang="ar" dir="rtl" maxLength={150}/>
        <label htmlFor="product-excerpt">Short description (English, optional)</label><textarea id="product-excerpt" name="description" rows={3} maxLength={500}/>
        <label htmlFor="product-price">Price (SAR)</label><input id="product-price" name="price" type="number" min="0.01" step="0.01" inputMode="decimal" required/>
        <label htmlFor="product-quantity">Stock quantity</label><input id="product-quantity" name="quantity" type="number" min="0" max="2147483647" step="1" inputMode="numeric" defaultValue={0}/>
        <label htmlFor="product-category">Marketplace category</label><select id="product-category" name="category" disabled={loading||Boolean(categoryError)}>
          <option value="">{loading?"Loading categories…":"Choose a category"}</option>
          {categories.map(category=><option key={category.id} value={category.id}>{displayCategory(category)}</option>)}
        </select>
        <small>Required to publish. You can save a draft without a category.</small>
        {categoryError&&<p role="status">Categories couldn’t load. <button type="button" onClick={reload}>Try again</button></p>}
      </fieldset>
      <fieldset className={s.form} disabled={busy}>
        <legend>Product photos (optional)</legend>
        <small>JPG, PNG or WebP. The first photo is the cover.</small>
        {!saved&&<label>Choose photos <input type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={e=>{pick(e.currentTarget.files);e.currentTarget.value="";}}/></label>}
        {photoNotice&&<p role="alert" className={s.alert}>{photoNotice}</p>}
        {!!images.length&&<ol className={s.inventory}>{images.map(image=><li key={image.id}><span><bdi>{image.file.name}</bdi></span>
          <button type="button" className={s.secondary} onClick={()=>{URL.revokeObjectURL(image.previewUrl);setImages(previous=>previous.filter(item=>item.id!==image.id));}}>Remove</button></li>)}</ol>}
      </fieldset>
      {error&&<p role="alert" className={s.alert}>{error} {limit&&<a href="/en/pricing">View seller plans</a>}</p>}
      <div className={s.actions}>
        {saved?<button type="submit" className={s.primary} disabled={busy}>{busy?"Uploading photos…":images.length?"Retry remaining photos":"Finish"}</button>:<>
          <button type="submit" className={s.secondary} value="draft" disabled={busy}>Save draft</button>
          <button type="submit" className={s.primary} value="publish" disabled={busy}>Publish product</button>
        </>}
        <a className={s.secondary} href={productsPath}>Back to products</a>
      </div>
    </form>
  </section>;
}
