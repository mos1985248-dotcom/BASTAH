import { Redis } from "@upstash/redis";
import { createHmac } from "node:crypto";
import { encryptMoyasarSecret, decryptSecret } from "./crypto";

const redis = process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
  ? new Redis({url:process.env.UPSTASH_REDIS_REST_URL,token:process.env.UPSTASH_REDIS_REST_TOKEN}) : null;
type Scope = "platform" | `merchant:${string}`;
function storageKey(scope:Scope,secret:string) {
  const digest=createHmac("sha256",secret).update(scope).digest("hex");
  return `moyasar:verification:${process.env.VERCEL_ENV ?? "development"}:${scope}:${digest}`;
}
export async function retainVerificationCode(scope:Scope,secret:string,code:string,webhookId:string) {
  if (!redis) return false;
  try {
    const expiresAt=Date.now()+29*60*1000;
    await redis.set(storageKey(scope,secret),encryptMoyasarSecret(JSON.stringify({scope,code,webhookId,expiresAt})),{ex:29*60});
    return true;
  } catch { return false; }
}
export async function readVerificationCode(scope:Scope,secret:string) {
  if(!redis) throw new Error("Verification storage unavailable");
  const value=await redis.get<string>(storageKey(scope,secret));
  if(typeof value!=="string") return null;
  const record=JSON.parse(decryptSecret(value));
  if(record.scope!==scope || !/^\d{6}$/.test(record.code) || !Number.isFinite(record.expiresAt) || record.expiresAt<=Date.now()) return null;
  return {code:record.code as string,expiresAt:new Date(record.expiresAt).toISOString()};
}
