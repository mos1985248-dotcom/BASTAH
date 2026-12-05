import { createHmac, timingSafeEqual } from "node:crypto";

export const TRACKING_CODE_SECONDS = 600;
export const isTrackingReference = (value: string) => /^TKT-[A-Z0-9]{4,32}$/.test(value);
export function trackingDigest(secret: string, purpose: string, ...data: string[]) {
  return createHmac("sha256", secret).update(JSON.stringify([purpose, ...data])).digest("hex");
}
export function validTrackingDigest(expected: string, actual: string) {
  return /^[a-f0-9]{64}$/.test(expected) && /^[a-f0-9]{64}$/.test(actual) &&
    timingSafeEqual(Buffer.from(expected,"hex"), Buffer.from(actual,"hex"));
}
