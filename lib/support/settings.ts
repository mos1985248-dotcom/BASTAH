import { normalizeSupportContact } from "./contact";

/** Only the explicitly public support settings may be serialized to visitors. */
export function getPublicSupportSettings() {
  const slaText = process.env.SUPPORT_SLA_TEXT?.trim().slice(0, 240) || null;
  return {
    slaText,
    email: normalizeSupportContact("email", process.env.SUPPORT_EMAIL),
    whatsappNumber: normalizeSupportContact("phone", process.env.WHATSAPP_NUMBER),
  };
}
