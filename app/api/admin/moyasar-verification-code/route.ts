import { NextResponse } from "next/server";
import { requireRole,AuthError } from "@/lib/auth";
import { readVerificationCode } from "@/lib/moyasar-verification-code";
export const dynamic="force-dynamic";
const json=(body:object,status=200)=>NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store, max-age=0"}});
export async function GET(){
  try{
    await requireRole("SUPER_ADMIN");
    const secret=process.env.PLATFORM_MOYASAR_WEBHOOK_SECRET;
    if(!secret) return json({error:"بوابة المنصة غير مهيأة"},503);
    return json({verification:await readVerificationCode("platform",secret)});
  }catch(err){return json({error:err instanceof AuthError?err.message:"تعذّر قراءة الرمز"},err instanceof AuthError?err.status:503);}
}
