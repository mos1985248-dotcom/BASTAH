import { NextResponse } from "next/server";
import { requireActiveStore, AuthError } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { decryptIfEncrypted } from "@/lib/crypto";
import {getPending} from "@/lib/merchant-moyasar-connect";
import { readVerificationCode } from "@/lib/moyasar-verification-code";
export const dynamic="force-dynamic";
const json=(body:object,status=200)=>NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store, max-age=0"}});
export async function GET() {
  try {
    const {storeId}=await requireActiveStore();
    const sub=await prisma.storeSubscription.findUnique({where:{storeId},select:{merchantGatewayWebhookSecret:true}});
    const pending=await getPending(storeId);
    const secret=pending?.webhookSecret??(sub?.merchantGatewayWebhookSecret?decryptIfEncrypted(sub.merchantGatewayWebhookSecret):null);
    if(!secret) return json({error:"احفظ بيانات الربط أولاً"},409);
    return json({verification:await readVerificationCode(`merchant:${storeId}`,secret)});
  } catch(err) { return json({error:err instanceof AuthError?err.message:"تعذّر قراءة الرمز"},err instanceof AuthError?err.status:503); }
}
