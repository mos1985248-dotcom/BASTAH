// Moyasar verification events contain a webhook ID, not a payment ID.
// The code is passed directly to Moyasar; never log it or return it to the caller.
export function parseMoyasarVerification(value: unknown) {
  if (!value || typeof value !== "object") return null;
  const event = value as { type?: unknown; secret_token?: unknown; live?: unknown; data?: { webhook_id?: unknown; verification_code?: unknown } };
  if (event.type !== "webhook_verification" || typeof event.secret_token !== "string" || !event.secret_token ||
      typeof event.data?.webhook_id !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(event.data.webhook_id) ||
      typeof event.data.verification_code !== "string" || !/^\d{6}$/.test(event.data.verification_code)) return null;
  return { webhookId: event.data.webhook_id, code: event.data.verification_code, secretToken: event.secret_token, live: typeof event.live === "boolean" ? event.live : undefined };
}
export async function verifyMoyasarWebhook(event: NonNullable<ReturnType<typeof parseMoyasarVerification>>, secretKey: string) {
  if (process.env.BASTAH_PROVIDER_TEST_ONLY === "1") return false;
  if (!/^sk_(test|live)_/.test(secretKey) || (event.live !== undefined && event.live !== secretKey.startsWith("sk_live_"))) return false;
  try {
    const response = await fetch("https://api.moyasar.com/v1/webhooks/" + encodeURIComponent(event.webhookId) + "/verify", {
      method:"POST", redirect:"error", cache:"no-store", signal:AbortSignal.timeout(10000),
      headers:{"Content-Type":"application/json",Authorization:"Basic " + Buffer.from(secretKey + ":").toString("base64")},
      body:JSON.stringify({code:event.code}),
    });
    if (!response.ok) { console.warn("[moyasar-verification-provider]", { status: response.status }); return false; }
    const result = await response.json();
    return result.id === event.webhookId && result.verified === true;
  } catch { console.warn("[moyasar-verification-provider] unavailable"); return false; }
}
