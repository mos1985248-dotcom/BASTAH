import { z } from "zod";
import { normalizeSupportContact } from "./contact";
import { redactSupportText } from "./redaction";

export const supportSources = ["munira", "public_support"] as const;
export const supportCategories = ["order", "billing", "stall", "technical", "other"] as const;

const shared = {
  message: z.string().trim().min(10).max(1800),
  confirm: z.literal(true),
};
export const supportIntakeInput = z.union([
  z.object({
    ...shared,
    source: z.enum(supportSources),
    category: z.enum(supportCategories),
    replyChannel: z.enum(["email", "phone"]),
    contact: z.string().trim().max(254),
    name: z.string().trim().max(100).optional(),
    orderReference: z.string().trim().max(80).optional(),
    attachTranscript: z.boolean().optional(),
    transcript: z.string().trim().max(4000).optional(),
    website: z.string().max(255).optional(),
  }).strict().superRefine((input, ctx) => {
    if (!normalizeSupportContact(input.replyChannel, input.contact)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["contact"], message: "Invalid support contact" });
    }
  }),
  // Compatibility with the previously deployed launcher; it supplied only a guest email.
  z.object({ ...shared, email: z.string().trim().email().max(254).optional() }).strict(),
]);

export function supportPriority(text: string): "URGENT" | "MEDIUM" {
  const normalized = text.normalize("NFKC").replace(/[\u0610-\u061a\u064b-\u065f\u0670\u0640]/g, "")
    .replace(/[أإآ]/g, "ا").replace(/\s+/g, " ");
  const charged = /خصم|انخصم|استقطع|سحب|دفعت|charged|debited|deducted|paid/i.test(normalized);
  const noConfirmation = /(?:لم|ما)\s+(?:يتم\s+)?(?:يتاكد|اتاكد|تاكد|تاكيد|يتسجل|تسجل)|(?:لا\s+يوجد|بدون)\s+(?:طلب|تاكيد)|الطلب\s+(?:غير\s+مؤكد|غير\s+موجود)|(?:no\s+(?:order|confirmation)|(?:order|payment)\b.{0,45}(?:not\s+(?:confirmed|created)|missing|didn.t\s+(?:go\s+through|confirm)|failed))/i.test(normalized);
  return charged && noConfirmation ? "URGENT" : "MEDIUM";
}

export function supportFreeText(input: {
  message: string;
  name?: string;
  orderReference?: string;
  attachTranscript?: boolean;
  transcript?: string;
}) {
  const optedInTranscript = input.attachTranscript === true && Boolean(input.transcript?.trim());
  return {
    message: redactSupportText(input.message),
    requesterName: input.name ? redactSupportText(input.name) : null,
    orderReference: input.orderReference ? redactSupportText(input.orderReference) : null,
    transcript: optedInTranscript ? redactSupportText(input.transcript!) : null,
  };
}
