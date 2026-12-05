import { prisma } from "@/lib/prisma";

export async function notifySupportIntake({ ticketId, ticketNumber, source, priority }: {
  ticketId: string; ticketNumber: string; source: string; priority: string;
}) {
  const admins = await prisma.user.findMany({ where: { isActive: true, role: { in: ["ADMIN", "SUPER_ADMIN"] } }, select: { id: true } });
  if (!admins.length) return;
  await prisma.notification.createMany({
    data: admins.map(({ id }) => ({
      userId: id, type: "SYSTEM",
      titleAr: priority === "URGENT" ? "طلب دعم عاجل" : "طلب دعم جديد",
      bodyAr: `${source === "munira" ? "منيرة" : "مركز المساعدة"} · ${ticketNumber}`,
      data: { supportIntakeTicketId: ticketId },
    })),
  });
}
