// app/api/admin/tickets/[id]/route.ts

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole, AuthError } from "@/lib/auth";
import { z } from "zod";
import { redactSupportText } from "@/lib/support/redaction";
import { sendGuestSupportEmail } from "@/lib/support/guest-mail";

export async function GET(_req: NextRequest, { params: routeParams }: { params: Promise<{ id: string }> }) {
  const params = await routeParams;
  try {
    await requireRole("ADMIN", "SUPER_ADMIN");

    const ticket = await prisma.supportTicket.findUnique({
      where: { id: params.id },
      include: {
        user: { select: { id: true, name: true, email: true, phone: true, role: true } },
        messages: {
          include: { user: { select: { id: true, name: true, role: true } } },
          orderBy: { createdAt: "asc" },
        },
      },
    });

    if (!ticket) return NextResponse.json({ error: "التذكرة غير موجودة" }, { status: 404 });
    return NextResponse.json({ ticket });
  } catch (err) {
    if (err instanceof AuthError) return NextResponse.json({ error: err.message }, { status: err.status });
    return NextResponse.json({ error: "حدث خطأ" }, { status: 500 });
  }
}

// Admin reply to ticket
export async function POST(req: NextRequest, { params: routeParams }: { params: Promise<{ id: string }> }) {
  const params = await routeParams;
  try {
    const admin = await requireRole("ADMIN", "SUPER_ADMIN");
    const parsed = z.object({content:z.string().trim().min(1).max(4000),isInternal:z.boolean().default(false)}).strict()
      .safeParse(await req.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: "الرد مطلوب وبحد أقصى 4000 حرف." }, { status: 400 });
    const { content, isInternal } = parsed.data;

    const ticket = await prisma.supportTicket.findUnique({ where: { id: params.id },
      select: { id: true, userId: true, ticketNumber: true, guestEmail: true, guestContactVerifiedAt:true },
    });
    if (!ticket) return NextResponse.json({ error: "التذكرة غير موجودة" }, { status: 404 });

    const message = await prisma.$transaction(async tx => {
      const saved = await tx.ticketMessage.create({
        data: { ticketId: params.id, userId: admin.id, content: redactSupportText(content), isInternal },
      });
      if (!isInternal) await tx.supportTicket.updateMany({
        where: { id: params.id, status: "OPEN" },
        data: { status: "IN_PROGRESS" },
      });
      return saved;
    });

    let notification: "sent" | "unavailable" | "not_applicable" = "not_applicable";
    if (!isInternal && ticket.userId) {
      const { createNotification } = await import("@/lib/notifications");
      const sent = await createNotification({
        userId: ticket.userId, type: "SYSTEM",
        titleAr: "رد جديد على طلب الدعم", titleEn: "New reply to your support request",
        bodyAr: "وصل رد من الدعم. افتح الطلب للاطّلاع عليه.",
        bodyEn: "Support has replied. Open your request to read the reply.",
        data: { ticketId: params.id },
      }).then(()=>true).catch(()=>false);
      notification = sent ? "sent" : "unavailable";
    } else if (!isInternal) {
      const sent = !!(ticket.guestEmail && ticket.guestContactVerifiedAt && await sendGuestSupportEmail(
        ticket.guestEmail, "Bastah Mart | رد على طلب الدعم",
        `وصل رد على طلب الدعم ${ticket.ticketNumber}. يمكن متابعة الطلب عبر مركز المساعدة في بسطة مارت.
Support has replied to request ${ticket.ticketNumber}. Visit the Bastah Mart help centre to view it.`,
      ));
      notification = sent ? "sent" : "unavailable";
    }
    return NextResponse.json({ message, notification }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) return NextResponse.json({ error: err.message }, { status: err.status });
    return NextResponse.json({ error: "حدث خطأ" }, { status: 500 });
  }
}
