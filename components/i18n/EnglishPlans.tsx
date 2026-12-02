"use client";
import { useEffect, useState } from "react";
import type { PlanConfig } from "@/components/pricing/plan-types";
import s from "@/app/en/english.module.css";
const names:Record<PlanConfig["plan"],string>={FREE:"Start",STARTER:"Grow",GROWTH:"Launch",PRO:"Flourish"};
export default function EnglishPlans(){
 const [plans,setPlans]=useState<PlanConfig[]|null>(null);
 const [error,setError]=useState(false);
 useEffect(()=>{let live=true;fetch("/api/subscription/plans").then(r=>{if(!r.ok)throw new Error("plans");return r.json()}).then(d=>{if(live)setPlans(d.plans)}).catch(()=>{if(live)setError(true)});return()=>{live=false}},[]);
 if(error)return <p role="alert">Plans could not be loaded. <a href="/pricing">View Arabic pricing.</a></p>;
 if(plans===null)return <p role="status">Loading plans…</p>;
 return <div className={s.grid}>{plans.map(p=><article className={s.card} key={p.plan}><h3>{names[p.plan]||p.nameAr}</h3><p><strong>{p.priceMonthly===0?"Free":"SAR "+p.priceMonthly+" / month"}</strong></p><p>{p.maxProducts===null?"Unlimited products":p.maxProducts+" products maximum"}</p><p>{p.hasDaftari?"Daftari included":"Daftari not included"}</p><p>{p.hasAIFeatures?"Munira tools, subject to plan limits":"Munira availability subject to plan"}</p>{(p.muniraTrialMessages??0)>0&&<p>{p.muniraTrialMessages} trial messages</p>}{(p.muniraMonthlyMessages??0)>0&&<p>{p.muniraMonthlyMessages} messages per month</p>}{p.hasCustomDomain&&<p>Custom domain</p>}{p.hasDiscountCodes&&<p>Discount codes</p>}<a href="/pricing" className={s.cta}>Full plan details (Arabic)</a></article>)}</div>;
}
