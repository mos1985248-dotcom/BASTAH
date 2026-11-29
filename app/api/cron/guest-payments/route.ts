import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { syncGuestInvoice } from "@/lib/guest-moyasar";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
export async function GET(req:NextRequest) {
  const secret = process.env.CRON_SECRET;
  const actual = Buffer.from(req.headers.get("authorization") ?? "");
  const expected = Buffer.from("Bearer " + (secret ?? ""));
  if (!secret || actual.length !== expected.length || !timingSafeEqual(actual,expected)) return NextResponse.json({error:"Unauthorized"},{status:401});
  const rows = await prisma.order.findMany({where:{id:{startsWith:"guest_"},paymentMethod:"CREDIT_CARD",status:"PENDING",paymentStatus:"PENDING",createdAt:{lte:new Date(Date.now()-30*60*1000)},OR:[{moyasarTxnId:null},{moyasarTxnId:{not:{startsWith:"guest-creating:"}}}]},select:{id:true},orderBy:{createdAt:"asc"},take:20});
  let resolved=0, pending=0, failed=0;
  const deadline=Date.now()+45000;
  for (const row of rows) {
    if (Date.now()>deadline) break;
    try { const result=await syncGuestInvoice(row.id,false); if(result.paymentStatus==="PENDING") pending++; else resolved++; }
    catch { failed++; }
  }
  // Ambiguous creation is deliberately retained for manual reconciliation rather than risking a double charge.
  const uncertain=await prisma.order.count({where:{id:{startsWith:"guest_"},paymentMethod:"CREDIT_CARD",status:"PENDING",paymentStatus:"PENDING",moyasarTxnId:{startsWith:"guest-creating:"},createdAt:{lte:new Date(Date.now()-30*60*1000)}}});
  return NextResponse.json({resolved,pending,failed,uncertain},{headers:{"Cache-Control":"no-store"}});
}
