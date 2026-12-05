"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useCurrentUser } from "@/app/providers";
import { api, ApiError } from "@/lib/api-client";
import { normalizeSaudiMobile } from "@/lib/phone";
import { afterOpeningSellerStall, sellerPlanName, type SellerPlan } from "@/lib/i18n/english-seller-start";
import s from "@/app/en/seller/seller.module.css";

export default function EnglishCreateStall({ selectedPlan = null }: { selectedPlan?: SellerPlan | null }) {
  const router=useRouter();
  const {refresh}=useCurrentUser();
  const pending=useRef(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(pending.current)return;
    const data=new FormData(event.currentTarget);
    const input=(key:string)=>String(data.get(key)??"").trim();
    const nameAr=input("name"),city=input("city"),whatsapp=normalizeSaudiMobile(input("whatsapp")),shortDesc=input("bio");
    if(nameAr.length<2||!city){setError("Enter a stall name and city.");return;}
    if(!whatsapp){setError("Enter a valid Saudi mobile number for WhatsApp, such as +966512345678.");return;}
    pending.current=true;
    setBusy(true);setError("");
    try{
      await api.post("/api/stores",{nameAr,city,whatsapp,shortDesc:shortDesc||undefined});
      await refresh();
      router.replace(afterOpeningSellerStall(selectedPlan));
    }catch(cause){
      const status=cause instanceof ApiError?cause.status:0;
      setError(status===409?"You already have a stall. Open the seller dashboard to manage it."
        :status===401?"Your session has expired. Sign in again to continue."
        :status===403?"This account cannot open a stall."
        :status===400||status===422?"Check your stall details and try again."
        :status===429?"Too many attempts. Wait a moment and try again.":"We couldn’t open your stall. Please try again.");
      pending.current=false;setBusy(false);
    }
  }
  return <section className={s.panel}>
    <h1 className={s.heading}>Open your stall</h1>
    <p className={s.intro}>Add the basics to create your stall on the free plan. Your name and description are shown to shoppers.</p>
    {selectedPlan && selectedPlan !== "FREE" && <p className={s.intro}><strong>Selected plan: {sellerPlanName(selectedPlan)}.</strong> You can review it after opening your stall. Nothing is charged here.</p>}
    <p className={s.intro}>Next, add your first product so shoppers have something to discover.</p>
    <form className={s.form} onSubmit={submit} aria-busy={busy}>
      <label htmlFor="en-stall-name">Stall name</label><input id="en-stall-name" name="name" required minLength={2} maxLength={100} dir="auto" readOnly={busy}/>
      <label htmlFor="en-stall-city">City</label><input id="en-stall-city" name="city" autoComplete="address-level2" required maxLength={50} dir="auto" readOnly={busy}/>
      <label htmlFor="en-stall-whatsapp">Stall WhatsApp number</label><input id="en-stall-whatsapp" name="whatsapp" type="tel" autoComplete="tel" placeholder="+966512345678" aria-describedby="en-stall-whatsapp-help" required readOnly={busy}/>
      <small id="en-stall-whatsapp-help">A Saudi mobile number that customers can use to reach your stall.</small>
      <label htmlFor="en-stall-bio">Short description (optional)</label><textarea id="en-stall-bio" name="bio" maxLength={160} rows={3} dir="auto" readOnly={busy}/>
      {error&&<p className={s.alert} role="alert">{error}</p>}
      <div className={s.actions}><button className={s.primary} type="submit" disabled={busy}>{busy?"Opening your stall…":"Open my stall"}</button><a className={s.secondary} href="/en/seller">Back to seller dashboard</a></div>
    </form>
  </section>;
}
