// app/api/support/tickets/[id]/messages/route.ts

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser, AuthError } from "@/lib/auth";
import { redactSupportText } from "@/lib/support/redaction";

export async function GET(_req: NextRequest, { params: routeParams }: { params: Promise<{ id: string }> }) {
  const { id } = await routeParams;
  try {
    const user = await requireUser();
    const ticket = await prisma.supportTicket.findFirst({
      where: { id, userId: user.id },
      select: {
        id: true, ticketNumber: true, subject: true, category: true, status: true, createdAt: true,
        messages: {
          where: { isInternal: false },
          orderBy: { createdAt: "asc" },
          select: {
            id: true, content: true, createdAt: true, isInternal: true,
            user: { select: { name: true, role: true } },
          },
        },
      },
    });
    if (!ticket) return NextResponse.json({ error: "طلب الدعم غير موجود" }, { status: 404 });
    const { messages, ...details } = ticket;
    return NextResponse.json({ ticket: { ...details, _count: { messages: messages.length } }, messages }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (err) {
    if (err instanceof AuthError) return NextResponse.json({ error: err.message }, { status: err.status });
    return NextResponse.json({ error: "تعذّر تحميل طلب الدعم" }, { status: 500 });
  }
}

export async function POST(req: NextRequest, { params: routeParams }: { params: Promise<{ id: string }> }) {
  const params = await routeParams;
  try {
    const user = await requireUser();
    const { content } = await req.json();
    if (typeof content !== "string" || !content.trim() || content.length > 4000) return NextResponse.json({ error: "الرسالة فارغة" }, { status: 400 });

    const ticket = await prisma.supportTicket.findFirst({
      where: { id: params.id, userId: user.id },
      select: { id: true, userId: true, status: true },
    });
    if (!ticket) return NextResponse.json({ error: "التذكرة غير موجودة" }, { status: 404 });
    if (ticket.status === "CLOSED") return NextResponse.json({ error: "هذه التذكرة مغلقة" }, { status: 409 });

    const message = await prisma.ticketMessage.create({
      data: { ticketId: ticket.id, userId: user.id, content: redactSupportText(content.trim()) },
      include: { user: { select: { name: true, role: true } } },
    });

    // Reopen if RESOLVED
    if (ticket.status === "RESOLVED") {
      await prisma.supportTicket.update({ where: { id: ticket.id }, data: { status: "IN_PROGRESS" } });
    }

    return NextResponse.json({ message }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) return NextResponse.json({ error: err.message }, { status: err.status });
    return NextResponse.json({ error: "حدث خطأ" }, { status: 500 });
  }
}
