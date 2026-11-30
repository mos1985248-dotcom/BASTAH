// Limit signed webhooks before allocating an unbounded request body.
export class WebhookBodyError extends Error {
  constructor(public readonly status: 400 | 413) { super("Invalid webhook body"); }
}
export async function readBoundedWebhookBody(req: Pick<Request, "body" | "headers">, maxBytes = 65536): Promise<string> {
  const length = req.headers.get("content-length");
  if (length !== null) {
    if (!/^\d+$/.test(length)) throw new WebhookBodyError(400);
    if (Number(length) > maxBytes) throw new WebhookBodyError(413);
  }
  if (!req.body) throw new WebhookBodyError(400);
  const reader = req.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let size = 0, result = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) throw new WebhookBodyError(413);
      result += decoder.decode(value, { stream: true });
    }
    return result + decoder.decode();
  } catch (error) {
    // Cancellation is best effort; never wait for a slow sender to finish.
    void reader.cancel().catch(() => {});
    if (error instanceof WebhookBodyError) throw error;
    throw new WebhookBodyError(400);
  } finally { reader.releaseLock(); }
}

import { normalizeSaudiMobile } from "./phone";
export function parseSmsHookPayload(raw: string): { phone: string; otp: string } | null {
  try {
    const payload = JSON.parse(raw);
    const phone = typeof payload?.user?.phone === "string" ? normalizeSaudiMobile(payload.user.phone) : null;
    const otp = payload?.sms?.otp;
    // Supabase OTP length can be configured. Accept bounded numeric strings
    // without coercion (preserve leading zeros).
    return phone && typeof otp === "string" && /^\d{4,10}$/.test(otp) ? { phone, otp } : null;
  } catch { return null; }
}
