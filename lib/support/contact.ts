import { z } from "zod";
import { normalizeSaudiMobile } from "../phone";

export type SupportReplyChannel = "email" | "phone";

export function normalizeSupportContact(channel: SupportReplyChannel, value: string | null | undefined): string | null {
  const text = value?.trim();
  if (!text || text.length > 254) return null;
  if (channel === "email") return z.string().email().safeParse(text).success ? text.toLowerCase() : null;
  const saudi = normalizeSaudiMobile(text);
  if (saudi) return saudi;
  const international = text
    .replace(/[٠-٩۰-۹]/g, digit => String(digit.charCodeAt(0) - (digit >= "۰" ? 1776 : 1632)))
    .replace(/[\s\-().]/g, "")
    .replace(/^00/, "+");
  return /^\+[1-9][0-9]{7,14}$/.test(international) ? international : null;
}
