import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { guestBuyerId, guestOrderIdPattern, guestSession } from "@/lib/guest-order-session";
import { authRateLimit, checkRateLimit } from "@/lib/rate-limit";
import { syncGuestInvoice, GuestPaymentError } from "@/lib/guest-moyasar";
export async function POST(req:NextRequest) {
  const json = (body:unknown,status=200) => NextResponse.json(body,{status,headers:{"Cache-Control":"no-store"}});
  if (!authRateLimit) return json({error:"الدفع غير متاح مؤقتًا"},503);
  if (req.headers.get("origin") !== req.nextUrl.origin) return json({error:"طلب غير صالح"},403);
  const token = guestSession(req);
  if (!token) return json({error:"الطلب غير متاح"},404);
  try {
    const parsed = z.object({id:z.string().regex(guestOrderIdPattern),start:z.boolean(),locale:z.enum(["ar","en"]).optional()}).safeParse(await req.json().catch(()=>null));
    if (!parsed.success) return json({error:"طلب غير صالح"},400);
    const {id,start,locale} = parsed.data;
    const order = await prisma.order.findFirst({where:{id,buyerId:guestBuyerId(token),paymentMethod:"CREDIT_CARD"},select:{id:true}});
    if (!order) return json({error:"الطلب غير متاح"},404);
    if (!(await checkRateLimit(authRateLimit,"guest-payment:"+id)).allowed) return json({error:"محاولات كثيرة"},429);
    return json(await syncGuestInvoice(id,start,locale??"ar"));
  } catch(error) {
    if (error instanceof GuestPaymentError) return json({error:error.message},error.status);
    console.error("[guest-payment]",error instanceof Error ? error.name : "error");
    return json({error:"تعذّر حسم الدفع، تحقق من الطلب نفسه ولا تنشئ طلبًا آخر"},503);
  }
}
