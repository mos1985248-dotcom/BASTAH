import { randomInt, randomUUID } from "node:crypto";
import { after, NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { normalizeSupportContact } from "@/lib/support/contact";
import { sendGuestSupportEmail } from "@/lib/support/guest-mail";
import { isTrackingReference, trackingDigest, validTrackingDigest } from "@/lib/support/tracking-proof";
import { consumeChallenge, loadChallenge, saveChallenge, trackingLimits, trackingSecret } from "@/lib/support/tracking";

const json = (payload: unknown, status = 200) =>
  NextResponse.json(payload, { status, headers: { "Cache-Control": "private, no-store" } });
const schema = z.discriminatedUnion("action",[
  z.object({ action:z.literal("start"), reference:z.string().trim().max(40),
    channel:z.enum(["email","phone"]), contact:z.string().trim().min(3).max(254), locale:z.enum(["ar","en"]).optional() }).strict(),
  z.object({ action:z.literal("verify"), challenge:z.string().uuid(), code:z.string().trim().regex(/^\d{6}$/) }).strict(),
]);

export async function POST(req: NextRequest) {
  if (req.headers.get("origin") !== req.nextUrl.origin) return json({ error: "invalid_request" }, 403);
  const secret = trackingSecret();
  if (!secret) return json({error:"verification_unavailable"},503);
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({error:"invalid_details"},400);
  const body = parsed.data;
  const ip = (req.headers.get("x-vercel-forwarded-for") ?? req.headers.get("x-forwarded-for"))?.split(",")[0]?.trim() || "unknown";
  const ipKey = trackingDigest(secret,"ip",ip);
  try {
    if (body.action === "start") {
      const reference = body.reference.toUpperCase();
      const contact = normalizeSupportContact(body.channel,body.contact);
      if (!contact || !isTrackingReference(reference)) return json({error:"invalid_details"},400);
      if (body.channel !== "email") return json({error:"channel_unavailable"},503);
      const contactHash = trackingDigest(secret,"contact",contact);
      const limits = await trackingLimits("start",ipKey,contactHash);
      if (limits.some(limit=>limit.unavailable)) return json({error:"verification_unavailable"},503);
      if (limits.some(limit=>!limit.allowed)) return json({error:"rate_limited"},429);

      const id = randomUUID();
      const code = randomInt(0,1_000_000).toString().padStart(6,"0");
      const ticket = await prisma.supportTicket.findFirst({
        where:{ticketNumber:reference,userId:null,guestEmail:{equals:contact,mode:"insensitive"}},
        select:{id:true},
      });
      await saveChallenge(id,{ticketId:ticket?.id ?? null,ticketNumber:reference,contactHash,codeHash:trackingDigest(secret,"code",id,code)});
      // Response is deliberately identical whether or not a ticket or matching email exists.
      if (ticket) {
        const english = body.locale === "en";
        after(async () => { await sendGuestSupportEmail(contact,english?"Bastah Mart support verification":"رمز التحقق لدعم بسطة مارت",
          english ? `Your verification code is ${code}. It expires in 10 minutes. Do not share it.`
            : `رمز متابعة طلب الدعم: ${code}. صلاحيته 10 دقائق. لا تشاركه مع أحد.`); });
      }
      return json({challenge:id},202);
    }

    const limits = await trackingLimits("verify",ipKey,body.challenge);
    if (limits.some(limit=>limit.unavailable)) return json({error:"verification_unavailable"},503);
    if (limits.some(limit=>!limit.allowed)) return json({error:"rate_limited"},429);
    const record = await loadChallenge(body.challenge);
    if (!record?.ticketId || !validTrackingDigest(record.codeHash,trackingDigest(secret,"code",body.challenge,body.code))) {
      return json({error:"invalid_code"},400);
    }
    const redeemed = await consumeChallenge(body.challenge);
    if (!redeemed || redeemed.ticketId !== record.ticketId || redeemed.codeHash !== record.codeHash) {
      return json({error:"invalid_code"},400);
    }
    const ticket = await prisma.supportTicket.findFirst({
      where:{id:record.ticketId,ticketNumber:record.ticketNumber,userId:null},
      select:{ticketNumber:true,status:true,guestEmail:true,messages:{
        where:{isInternal:false},orderBy:{createdAt:"desc"},take:50,select:{content:true,createdAt:true},
      }},
    });
    const currentContact = ticket?.guestEmail && normalizeSupportContact("email",ticket.guestEmail);
    if (!ticket || !currentContact || !validTrackingDigest(redeemed.contactHash,trackingDigest(secret,"contact",currentContact))) {
      return json({error:"invalid_code"},400);
    }
    const verified = await prisma.supportTicket.updateMany({
      where: { id: record.ticketId, userId: null, guestEmail: ticket.guestEmail },
      data: { guestContactVerifiedAt: new Date() },
    });
    if (!verified.count) return json({error:"invalid_code"},400);
    return json({ticket:{ticketNumber:ticket.ticketNumber,status:ticket.status,messages:ticket.messages.reverse()}});
  } catch {
    return json({error:"verification_unavailable"},503);
  }
}
