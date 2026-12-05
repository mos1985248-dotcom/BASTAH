import { createHmac, randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkCriticalRateLimit, publicTicketContactLimit, publicTicketIpLimit, publicTicketLimit } from "@/lib/rate-limit";
import { getCurrentUser } from "@/lib/auth";
import { normalizeSupportContact, type SupportReplyChannel } from "@/lib/support/contact";
import { supportFreeText, supportIntakeInput, supportPriority } from "@/lib/support/intake";
import { notifySupportIntake } from "@/lib/support/notify-intake";
import { getPublicSupportSettings } from "@/lib/support/settings";

const noCache = { "Cache-Control": "private, no-store" };
function json(value: unknown, status = 200) {
  return NextResponse.json(value, { status, headers: noCache });
}

export async function GET() {
  return json(getPublicSupportSettings());
}

async function readIntakeJson(req: NextRequest, maxBytes: number): Promise<unknown> {
  if (Number(req.headers.get("content-length")) > maxBytes || !req.body) return null;
  const reader = req.body.getReader();
  const decoder = new TextDecoder();
  let bytes = 0;
  let raw = "";
  try {
    for (;;) {
      const chunk = await reader.read();
      if (chunk.done) return JSON.parse(raw + decoder.decode());
      bytes += chunk.value.byteLength;
      if (bytes > maxBytes) {
        void reader.cancel().catch(() => {});
        return null;
      }
      raw += decoder.decode(chunk.value, { stream: true });
    }
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

export async function POST(req: NextRequest) {
  const invalidInput = () => json({ error: "راجع بيانات التواصل ووصف المشكلة وأكّد الإرسال." }, 400);
  const unavailable = () => json({ error: "تعذّر إرسال التذكرة الآن. يمكنك إعادة المحاولة." }, 503);
  const body = supportIntakeInput.safeParse(await readIntakeJson(req, 24_000));
  if (!body.success) return invalidInput();
  const input = body.data;
  if ("website" in input && input.website?.trim()) return invalidInput();

  try {
    // HMAC separates rate buckets without exposing contact details or easily guessable hashes.
    const secret = process.env.SUPPORT_RATE_LIMIT_SECRET?.trim() || process.env.UPSTASH_REDIS_REST_TOKEN;
    if (!secret && process.env.NODE_ENV === "production") return unavailable();
    const key = (kind: string, value: string) =>
      createHmac("sha256", secret || "support-intake-local").update(`support:intake:${kind}:${value}`).digest("hex");
    const ip = (req.headers.get("x-vercel-forwarded-for") ?? req.headers.get("x-forwarded-for"))?.split(",")[0].trim() || "unknown";
    // Check IP first to avoid letting a saturated client use up arbitrary contact buckets.
    const respondToLimit = (decision: Awaited<ReturnType<typeof checkCriticalRateLimit>>) =>
      decision.unavailable ? unavailable() : json({ error: "تم بلوغ حد طلبات الدعم. يمكنك المحاولة لاحقًا." }, 429);
    const ipDecision = await checkCriticalRateLimit(publicTicketIpLimit, key("ip", ip));
    if (!ipDecision.allowed) return respondToLimit(ipDecision);
    const user = await getCurrentUser();
    const modern = "replyChannel" in input;
    const source = modern ? input.source : "munira";
    const legacyEmail = !modern && "email" in input ? input.email : undefined;
    const replyChannel: SupportReplyChannel = modern ? input.replyChannel : (user?.email || legacyEmail ? "email" : "phone");
    const contact = normalizeSupportContact(replyChannel, modern ? input.contact : replyChannel === "email" ? (user?.email || legacyEmail) : user?.phone);
    if (!contact) return invalidInput();

    if (user) {
      const userDecision = await checkCriticalRateLimit(publicTicketLimit, key("account", user.id));
      if (!userDecision.allowed) return respondToLimit(userDecision);
    }
    const contactDecision = await checkCriticalRateLimit(publicTicketContactLimit, key(replyChannel, contact));
    if (!contactDecision.allowed) return respondToLimit(contactDecision);

    const fields = supportFreeText(input);
    const consentAt = new Date();
    const priority = supportPriority(input.message);
    const userId = user?.id ?? null;
    const ticket = await prisma.supportTicket.create({
      data: {
        ticketNumber: `TKT-${randomUUID().replace(/-/g, "").slice(0, 16).toUpperCase()}`,
        userId,
        guestEmail: !userId && replyChannel === "email" ? contact : null,
        guestPhone: !userId && replyChannel === "phone" ? contact : null,
        replyEmail: userId && replyChannel === "email" ? contact : null,
        replyPhone: userId && replyChannel === "phone" ? contact : null,
        replyChannel,
        requesterName: fields.requesterName,
        orderReference: fields.orderReference,
        source,
        subject: source === "munira" ? "طلب دعم من منيرة" : "طلب دعم",
        category: modern ? input.category : "other",
        priority,
        consentAt,
        transcriptConsentAt: fields.transcript ? consentAt : null,
        messages: { create: [
          { userId, content: fields.message, isInternal: false },
          ...(fields.transcript ? [{ userId, content: `محادثة أُرفقت بموافقة مقدّم الطلب:\n${fields.transcript}`, isInternal: true }] : []),
        ] },
      },
      select: { id: true, ticketNumber: true },
    });
    // Never turn a successfully created ticket into a submission error on a notification failure.
    await notifySupportIntake({ ticketId: ticket.id, ticketNumber: ticket.ticketNumber, source, priority }).catch(() => {});
    return json({ ticketNumber: ticket.ticketNumber, replyChannel }, 201);
  } catch {
    return unavailable();
  }
}
