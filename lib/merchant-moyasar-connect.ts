import { Redis } from "@upstash/redis";
import { createHmac, randomBytes } from "node:crypto";
import { encryptMoyasarSecret, decryptSecret } from "./crypto";
export const events=["payment_paid","payment_failed","payment_voided","payment_captured","payment_refunded","payment_abandoned"];
export const validPair=(pk:string,sk:string)=>/^pk_(test|live)_[A-Za-z0-9_-]+$/.test(pk)&&/^sk_(test|live)_[A-Za-z0-9_-]+$/.test(sk)&&pk.split("_")[1]===sk.split("_")[1];
export type Credentials={publishableKey:string;secretKey:string;webhookSecret:string;attempted?:boolean};
type Hook={id:string;url:string;http_method:string;verified?:boolean;events?:string[]};
const redis=process.env.UPSTASH_REDIS_REST_URL&&process.env.UPSTASH_REDIS_REST_TOKEN?new Redis({url:process.env.UPSTASH_REDIS_REST_URL,token:process.env.UPSTASH_REDIS_REST_TOKEN}):null;
function store(){if(!redis)throw new ConnectError("تعذّر تهيئة التخزين الآمن",503);return redis;}
const key=(id:string)=>`moyasar:connect:${process.env.VERCEL_ENV??"development"}:${id}`;
export class ConnectError extends Error{constructor(message:string,public status=502,public providerStatus?:number){super(message); }}
export function hookUrl(storeId:string,secret:string){
  // Fixed production origin, never supplied by the browser.
  const u=new URL("https://bastah-three.vercel.app/api/payments/moyasar/webhook");
  u.searchParams.set("storeId",storeId);u.searchParams.set("binding",createHmac("sha256",secret).update("bastah-moyasar:"+storeId).digest("hex").slice(0,32));
  return u.toString();
}
export function newCredentials(publishableKey:string,secretKey:string):Credentials{return {publishableKey,secretKey,webhookSecret:randomBytes(32).toString("hex")};}
export async function getPending(id:string):Promise<Credentials|null>{
  const v=await store().get<string>(key(id));return typeof v==="string"?JSON.parse(decryptSecret(v)):null;
}
export async function savePending(id:string,c:Credentials){await store().set(key(id),encryptMoyasarSecret(JSON.stringify(c)),{ex:7*24*3600});}
export async function clearPending(id:string){await store().del(key(id));}
export async function withConnectLock<T>(id:string,fn:()=>Promise<T>){
  const r=store(),k=key(id)+":lock",token=randomBytes(16).toString("hex");
  if(!await r.set(k,token,{nx:true,ex:90}))throw new ConnectError("تجري معالجة طلب ربط سابق. حاول بعد قليل.",409);
  try{return await fn();}finally{try{await r.eval("if redis.call('GET',KEYS[1]) == ARGV[1] then return redis.call('DEL',KEYS[1]) else return 0 end",[k],[token]);}catch{/* expires automatically */}}
}
async function request<T>(secret:string,path:string,method="GET",body?:object):Promise<T>{
  // This flow pins its webhook to production; do not provision it from staging.
  if (process.env.BASTAH_PROVIDER_TEST_ONLY === "1") throw new ConnectError("Merchant webhook enrollment is disabled in provider staging.", 403);
  let res:Response;
  try{res=await fetch("https://api.moyasar.com/v1"+path,{method,redirect:"error",cache:"no-store",signal:AbortSignal.timeout(10000),headers:{Authorization:"Basic "+Buffer.from(secret+":").toString("base64"),"Content-Type":"application/json"},body:body?JSON.stringify(body):undefined});}
  catch{throw new ConnectError("تعذّر الاتصال بميسر. تحقق من حالة الربط قبل إعادة المحاولة.",503);}
  if(!res.ok)throw new ConnectError(res.status===401||res.status===403?"مفتاح ميسر غير صالح أو لا يملك صلاحية إدارة الإشعارات.":res.status===429?"انتظر دقيقة قبل طلب رمز جديد.":"تعذّر تنفيذ الطلب لدى ميسر ("+res.status+").",res.status===429?429:res.status===401||res.status===403?422:502,res.status);
  try{return await res.json();}catch{throw new ConnectError("استجابة ميسر غير مكتملة",502);}
}
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const verifiedHook=(h:Hook|null,url:string)=>!!h&&h.url===url&&h.http_method?.toLowerCase()==="post"&&h.verified===true&&events.every(e=>h.events?.includes(e));
export async function findHook(c:Credentials,url:string):Promise<Hook|null>{
  const list=await request<{webhooks:Hook[]}>(c.secretKey,"/webhooks");
  if(!Array.isArray(list.webhooks))throw new ConnectError("تعذّر التحقق من إشعارات ميسر");
  const matches=list.webhooks.filter(h=>h.url===url);
  if(matches.length>1)throw new ConnectError("توجد إشعارات مكررة لهذا الربط. تواصل مع الدعم.",409);
  if(!matches.length)return null;
  const h=matches[0];if(!uuid.test(h.id))throw new ConnectError("معرّف إشعار غير صالح");
  return typeof h.verified==="boolean"?h:await request<Hook>(c.secretKey,"/webhooks/"+h.id);
}
export async function createHook(c:Credentials,url:string){
  const h=await request<Hook>(c.secretKey,"/webhooks","POST",{http_method:"post",url,shared_secret:c.webhookSecret,events});
  if(!uuid.test(h.id)||h.url!==url)throw new ConnectError("تعذّر مطابقة إشعار ميسر");
  return h;
}
export async function resendHook(c:Credentials,h:Hook){
  if(!uuid.test(h.id))throw new ConnectError("معرّف إشعار غير صالح");
  await request(c.secretKey,"/webhooks/"+h.id+"/resend_verification","POST");
}
