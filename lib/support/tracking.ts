import { Redis } from "@upstash/redis";
import { Ratelimit } from "@upstash/ratelimit";
import { enforceCriticalLimit } from "@/lib/critical-rate-limit";
import { guestSupportEmailConfigured } from "./guest-mail";
import { TRACKING_CODE_SECONDS } from "./tracking-proof";

const redis = process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
  ? new Redis({url:process.env.UPSTASH_REDIS_REST_URL,token:process.env.UPSTASH_REDIS_REST_TOKEN}) : null;
const startIp = redis ? new Ratelimit({ redis, limiter: Ratelimit.slidingWindow(12,"1 h"), prefix:"support:track:start:ip" }) : null;
const startContact = redis ? new Ratelimit({ redis, limiter: Ratelimit.slidingWindow(4,"1 h"), prefix:"support:track:start:contact" }) : null;
const verifyIp = redis ? new Ratelimit({ redis, limiter: Ratelimit.slidingWindow(24,"1 h"), prefix:"support:track:verify:ip" }) : null;
const verifyChallenge = redis ? new Ratelimit({ redis, limiter: Ratelimit.slidingWindow(5,"10 m"), prefix:"support:track:verify:challenge" }) : null;
const key = (id: string) => "support:track:code:" + id;
export type TrackingChallenge = { ticketId: string | null; ticketNumber: string; contactHash: string; codeHash: string };

export function trackingSecret() {
  const secret = process.env.SUPPORT_TRACKING_SECRET?.trim();
  return redis && secret && secret.length >= 32 && guestSupportEmailConfigured() ? secret : null;
}
export async function trackingLimits(stage: "start" | "verify", ipKey: string, secondaryKey: string) {
  const limits = stage === "start" ? [startIp,startContact] : [verifyIp,verifyChallenge];
  return Promise.all(limits.map((limiter, index) => enforceCriticalLimit(limiter,index===0?ipKey:secondaryKey,true)));
}
export async function saveChallenge(id: string, record: TrackingChallenge) {
  if (!redis) throw new Error("Tracking unavailable");
  await redis.set(key(id), record, { ex: TRACKING_CODE_SECONDS });
}
export async function loadChallenge(id: string) {
  if (!redis) return null;
  return redis.get<TrackingChallenge>(key(id));
}
export async function consumeChallenge(id: string) {
  if (!redis) return null;
  // Atomically read and delete; concurrent confirmations cannot redeem twice.
  return redis.getdel<TrackingChallenge>(key(id));
}
