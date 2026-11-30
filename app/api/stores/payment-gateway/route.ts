import { NextRequest,NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireActiveStore,AuthError } from "@/lib/auth";
import { encryptMoyasarSecret,decryptSecret,decryptIfEncrypted,assertMoyasarEncryptionConfigured } from "@/lib/crypto";
import { validateMoyasarKey } from "@/lib/moyasar";
import { ConnectError,validPair,newCredentials,hookUrl,findHook,createHook,resendHook,verifiedHook,getPending,savePending,clearPending,withConnectLock,type Credentials } from "@/lib/merchant-moyasar-connect";
export const dynamic="force-dynamic";
export const maxDuration=60;
const json=(body:object,status=200)=>NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store"}});
const select={merchantMoyasarPublishableKey:true,merchantMoyasarSecretKeyEnc:true,merchantGatewayWebhookSecret:true,merchantGatewayConnectedAt:true};
type Stored={merchantMoyasarPublishableKey:string|null;merchantMoyasarSecretKeyEnc:string|null;merchantGatewayWebhookSecret:string|null;merchantGatewayConnectedAt:Date|null};
function existing(s:Stored|null):Credentials|null{
  return s?.merchantMoyasarPublishableKey&&s.merchantMoyasarSecretKeyEnc&&s.merchantGatewayWebhookSecret?{publishableKey:s.merchantMoyasarPublishableKey,secretKey:decryptSecret(s.merchantMoyasarSecretKeyEnc),webhookSecret:decryptIfEncrypted(s.merchantGatewayWebhookSecret)}:null;
}
function result(c:Credentials|null,connected:boolean,pending:boolean,hasHook:boolean,connectedAt:Date|null,message?:string){
  return {connected,pending,hasHook,configured:!!c,publishableKey:c?.publishableKey??null,connectedAt,mode:c?.publishableKey.startsWith("pk_test_")?"test":"live",message};
}
function error(err:unknown){if(!(err instanceof AuthError||err instanceof ConnectError))console.warn("[merchant-moyasar-connect] internal_error", {name:err instanceof Error?err.name:"unknown"});return json({error:err instanceof AuthError||err instanceof ConnectError?err.message:"تعذّر ربط ميسر. حاول مرة أخرى."},err instanceof AuthError||err instanceof ConnectError?err.status:503);}
export async function GET(){
  try{
    const {storeId}=await requireActiveStore();
    const sub=await prisma.storeSubscription.findUnique({where:{storeId},select});
    const pending=await getPending(storeId), c=pending??existing(sub);
    if(!c)return json(result(null,false,false,false,null));
    if(pending)return json(result(c,false,true,false,null));
    const h=await findHook(c,hookUrl(storeId,c.webhookSecret));
    return json(result(c,verifiedHook(h,hookUrl(storeId,c.webhookSecret)),false,!!h,sub?.merchantGatewayConnectedAt??null));
  }catch(err){return error(err);}
}
export async function POST(req:NextRequest){
  try{
    const {storeId}=await requireActiveStore();
    try { assertMoyasarEncryptionConfigured(); } catch { throw new ConnectError("مفتاح تشفير ميسر غير مهيأ. تواصل مع إدارة بسطة مارت.",503); }
    const body=await req.json();
    const action=body?.action??"connect";
    if(!["connect","resume","refresh","resend"].includes(action))return json({error:"طلب غير صالح"},400);
    return await withConnectLock(storeId,async()=>{
      const sub=await prisma.storeSubscription.findUnique({where:{storeId},select});
      if(!sub)throw new ConnectError("لا يوجد اشتراك لهذه البسطة",404);
      const old=existing(sub);
      let c=await getPending(storeId);
      if(action==="connect"){
        const pk=typeof body.publishableKey==="string"?body.publishableKey.trim():"", sk=typeof body.secretKey==="string"?body.secretKey.trim():"";
        if(pk.length>512||sk.length>512||!validPair(pk,sk))throw new ConnectError("أدخل مفتاحين من نفس البيئة (اختبار أو إنتاج).",400);
        if(old&&(old.publishableKey!==pk||old.secretKey!==sk))throw new ConnectError("لا يمكن تغيير مفاتيح حساب مرتبط من هذه الصفحة. تواصل مع الدعم.",409);
        if(c&&(c.publishableKey!==pk||c.secretKey!==sk))throw new ConnectError("توجد محاولة ربط قائمة بمفاتيح أخرى. تواصل مع الدعم لإلغائها.",409);
        if(!c&&!old){if(!await validateMoyasarKey(sk))throw new ConnectError("تعذّر التحقق من المفتاح السري لدى ميسر.",422);c=newCredentials(pk,sk);await savePending(storeId,c);}
      }
      c=c??old;
      if(!c)throw new ConnectError("أدخل مفاتيح ميسر أولًا.",400);
      const url=hookUrl(storeId,c.webhookSecret);
      let h=await findHook(c,url);
      if(!h&&(action==="connect"||action==="resume")){
        if(c.attempted)throw new ConnectError("لم تظهر نتيجة إنشاء الإشعار السابق في ميسر. تحقق من حساب ميسر قبل إنشاء إشعار آخر.",409);
        c={...c,attempted:true};
        await savePending(storeId,c);
        try{h=await createHook(c,url);}catch(err){
          if(err instanceof ConnectError&&[400,401,403,422].includes(err.providerStatus??0))await savePending(storeId,{...c,attempted:false});
          throw err;
        }
      }
      if(h&&action==="resend"&&!verifiedHook(h,url)){await resendHook(c,h);}
      if(verifiedHook(h,url)){
        // No unverified new credentials reach checkout; do not overwrite another account.
        const updated=await prisma.storeSubscription.updateMany({where:{storeId,merchantMoyasarSecretKeyEnc:sub.merchantMoyasarSecretKeyEnc,merchantGatewayWebhookSecret:sub.merchantGatewayWebhookSecret},data:{merchantMoyasarPublishableKey:c.publishableKey,merchantMoyasarSecretKeyEnc:old?sub.merchantMoyasarSecretKeyEnc:encryptMoyasarSecret(c.secretKey),merchantGatewayWebhookSecret:old?sub.merchantGatewayWebhookSecret:encryptMoyasarSecret(c.webhookSecret),merchantGatewayConnectedAt:sub.merchantGatewayConnectedAt??new Date()}});
        if(updated.count!==1)throw new ConnectError("تغيّرت بيانات الربط أثناء المعالجة. أعد التحقق.",409);
        await clearPending(storeId).catch(()=>{});
        return json(result(c,true,false,true,sub.merchantGatewayConnectedAt??new Date()));
      }
      return json(result(c,false,true,!!h,null,h?"تم تسجيل الإشعار. جارٍ انتظار توثيق ميسر.":"لم يُعثر على إشعار مطابق. اضغط استكمال الربط."));
    });
  }catch(err){return error(err);}
}
