// Opt-in adapter. A support inbox alone does not authorize an outbound sender.
export function guestSupportEmailConfigured() {
  return process.env.SUPPORT_TRACKING_EMAIL_ENABLED === "true" &&
    !!process.env.RESEND_API_KEY?.trim() && !!process.env.SUPPORT_EMAIL_FROM?.trim();
}

export async function sendGuestSupportEmail(to: string, subject: string, message: string) {
  if (!guestSupportEmailConfigured()) return false;
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.SUPPORT_EMAIL_FROM, to: [to], subject, text: message }),
      cache: "no-store",
      signal: AbortSignal.timeout(4500),
    });
    return response.ok;
  } catch {
    return false;
  }
}
