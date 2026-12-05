"use client";
import { useRef,useState,useEffect } from "react";
import { useRouter,useSearchParams } from "next/navigation";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";
import { api } from "@/lib/api-client";
import { normalizeSaudiMobile } from "@/lib/phone";
import { useCurrentUser } from "@/app/providers";
import { finishLogin,safeRedirect } from "@/components/auth/finishLogin";
import PhoneAuthForm from "@/components/auth/PhoneAuthForm";
import GoogleButton from "@/components/auth/GoogleButton";
import s from "@/app/en/english.module.css";
import { englishAccountPath, englishSignInHref } from "@/lib/i18n/english-account";
import { sellerBillingPath, sellerCreatePath, sellerPlan, sellerPlanFromDestination, sellerPlanHref, sellerPlanName, sellerRegisterHref, type SellerPlan } from "@/lib/i18n/english-seller-start";

type Role = "BUYER" | "SELLER";
const termsPath = englishAccountPath + "/terms";
const registrationRoles = [
 { id:"BUYER", label:"Buyer", description:"Shop the souk and track your orders." },
 { id:"SELLER", label:"Seller", description:"Open a stall and sell your products." },
] as const;
function signupTerms(redirect: string | null, role: Role, plan: SellerPlan | null){
 const target = role === "SELLER" ? (plan ? sellerPlanHref(sellerBillingPath, plan) : sellerCreatePath) : redirect;
 return target ? termsPath+"?redirect="+encodeURIComponent(target) : termsPath;
}
export default function EnglishAuth({register=false}:{register?:boolean}){
 const router=useRouter(),params=useSearchParams(),{refresh,user,loading}=useCurrentUser();
 const [email,setEmail]=useState(""),[password,setPassword]=useState(""),[name,setName]=useState(""),[phone,setPhone]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState(params.get("error")==="oauth"?"Google sign-in failed. Please try again.":""),[sent,setSent]=useState(false);
 const [method,setMethod]=useState<"email"|"phone">("email");
 const [role,setRole]=useState<Role>(()=>params.get("role")==="seller"?"SELLER":"BUYER");
 const seller=register&&role==="SELLER";
 const lock=useRef(false);
 const redirect=safeRedirect(params.get("redirect"));
 const next=redirect||englishAccountPath;
 const selectedPlan=sellerPlan(params.get("plan")) ?? sellerPlanFromDestination(redirect);
 const terms=signupTerms(redirect,role,selectedPlan);
 useEffect(()=>{
  if(register&&!loading&&user)router.replace(signupTerms(redirect,user.role==="SELLER"?"SELLER":"BUYER",selectedPlan));
 },[register,loading,user,router,redirect,selectedPlan]);
 async function submit(event:React.FormEvent<HTMLFormElement>){event.preventDefault();if(lock.current)return;
 if(!email.trim()||!password||(register&&(!name.trim()||password.length<8))){setError("Complete the required fields. Use at least eight characters for a new password.");return}
 const mobile=normalizeSaudiMobile(phone);if(register&&(seller||phone.trim())&&!mobile){setError(seller?"Enter a valid Saudi mobile number.":"Enter a valid Saudi mobile number or leave it blank.");return}
 lock.current=true;setBusy(true);setError("");
 try{const supabase=getSupabaseBrowserClient();
 if(register){const callback=new URL("/auth/callback",window.location.origin);callback.searchParams.set("next",terms);const {data,error}=await supabase.auth.signUp({email,password,options:{data:{name:name.trim(),phone:mobile||null,role},...(seller?{emailRedirectTo:callback.toString()}:{})}});if(error)throw error;if(!data.session){setSent(true);return;}await api.post("/api/auth/sync",{name:name.trim(),phone:mobile||undefined,role});await refresh();router.push(terms);}
 else {const {error}=await supabase.auth.signInWithPassword({email,password});if(error)throw error;const message=await finishLogin(router,refresh,next);if(message)setError("Unable to access your account. Contact support if the issue persists.");}
 }catch{setError(register?"Unable to create your account. Check your details or sign in if you already have an account.":"Unable to sign in. Check your credentials or try your original sign-in method.");}finally{lock.current=false;setBusy(false)}
 }
 return <article className={s.article}><h1>{register?"Create your account":"Welcome back"}</h1><p>{register?"Join Bastah Mart as a buyer or a seller.":"Sign in to shop and manage your orders."}</p>{sent?<><p role="status">Check your email for the confirmation link. Once confirmed, sign in to continue.</p><a href={englishSignInHref(terms)}>Sign in</a></>:<div className={s.purchase}>{register&&<fieldset className={s.registerRoles} disabled={busy}>
 <legend>Account type</legend>
 {registrationRoles.map(option=><label key={option.id} className={s.choice}>
 <input type="radio" name="registration-role" value={option.id} checked={role===option.id} onChange={()=>{setRole(option.id);setError("");}}/>
 <span><strong>{option.label}</strong><small>{option.description}</small></span>
 </label>)}
 </fieldset>}
 {seller&&<><p className={s.note}>Create your account, set up your stall, then add your first product.</p>
 {selectedPlan && <p className={s.note}><strong>Selected plan: {sellerPlanName(selectedPlan)}.</strong> {selectedPlan === "FREE" ? "Open on Beginning at no charge." : "Your stall opens on Beginning first. Review and confirm any paid change after setup."}</p>}</>}
 <GoogleButton english label={register?"Register with Google":"Continue with Google"} role={register?role:undefined} next={register?terms:next}/>
 <div className={s.actions}><button type="button" aria-pressed={method==="email"} onClick={()=>setMethod("email")}>Email</button><button type="button" aria-pressed={method==="phone"} onClick={()=>setMethod("phone")}>Mobile number</button></div>
 {method==="phone"?<>{register&&<label>Full name<input value={name} onChange={e=>setName(e.target.value)} autoComplete="name"/></label>}<PhoneAuthForm key={register?role:"login"} english mode={register?"register":"login"} name={name} role={register?role:undefined} redirectTo={register?terms:next}/></>:<form className={s.purchase} onSubmit={submit}>{register&&<><label>Full name<input autoComplete="name" value={name} onChange={e=>setName(e.target.value)} required/></label><label>{seller?"Saudi mobile number":"Saudi mobile (optional)"}<input type="tel" autoComplete="tel" value={phone} onChange={e=>setPhone(e.target.value)} required={seller}/></label></>}<label>Email address<input type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} required/></label><label>Password{register?" (at least 8 characters)":""}<input type="password" autoComplete={register?"new-password":"current-password"} value={password} onChange={e=>setPassword(e.target.value)} minLength={register?8:undefined} required/></label>
 {register&&<p>By creating an account, you agree to the <a href="/en/terms">terms</a> and <a href="/en/privacy">privacy policy</a>. You can review the current version after signing in.</p>}{error&&<p role="alert">{error}</p>}<button disabled={busy}>{busy?"Please wait…":register?"Create account":"Sign in"}</button></form>}
 {!register&&<a href="/en/reset-password">Forgot password?</a>}<a href={register?englishSignInHref(seller?(selectedPlan?sellerPlanHref(sellerBillingPath,selectedPlan):"/en/seller"):next):selectedPlan?sellerRegisterHref(selectedPlan):"/en/register?redirect="+encodeURIComponent(next)}>{register?"Already have an account? Sign in":"New here? Create an account"}</a></div>}</article>
}
