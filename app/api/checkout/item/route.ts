import { checkoutTiming } from "@/lib/checkout-performance";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser, AuthError } from "@/lib/auth";
import { GOOD_STANDING_STATUSES } from "@/lib/subscription-limits";
import { couponStores } from "@/lib/entitlements";

export async function GET(req:NextRequest) {
  const timing=checkoutTiming("direct-checkout-item");
  const json = (body:unknown,status=200) => NextResponse.json(body,{status,headers:timing.headers()});
  try {
    await requireUser();timing.mark("auth");
    const q=req.nextUrl.searchParams;
    const parsed=z.object({storeId:z.string().cuid(),productId:z.string().cuid(),variantId:z.string().cuid().optional(),quantity:z.coerce.number().int().min(1).max(99)}).safeParse({storeId:q.get("storeId"),productId:q.get("productId"),variantId:q.get("variantId")??undefined,quantity:q.get("quantity")});
    if(!parsed.success)return json({error:"بيانات المنتج غير صالحة"},400);
    const {storeId,productId,variantId,quantity}=parsed.data;
    const product=await prisma.product.findFirst({where:{id:productId,storeId,status:"ACTIVE",store:{status:"ACTIVE",subscription:{status:{in:GOOD_STANDING_STATUSES}}}},select:{id:true,nameAr:true,nameEn:true,mainImage:true,price:true,quantity:true,status:true,variants:{select:{id:true,nameAr:true,nameEn:true,options:true,price:true,quantity:true,image:true}},store:{select:{id:true,nameAr:true,nameEn:true,slug:true,city:true,whatsapp:true,pickupEnabled:true,subscription:{select:{bankTransferEnabled:true}}}}}});
    if(!product)return json({error:"المنتج غير متاح"},404);
    const {variants,...publicProduct}=product;
    const variant=variantId?variants.find(v=>v.id===variantId):null;
    if((variantId&&!variant)||(!variantId&&variants.length))return json({error:"اختر خيار المنتج الصحيح"},400);
    if(quantity>Math.min(product.quantity,variant?.quantity??product.quantity))return json({error:"الكمية المتاحة غير كافية"},409);
    timing.mark("product");
    const coupons=await couponStores([storeId]);
    timing.mark("coupons");
    return json({items:[{id:"direct:"+productId,quantity,variantId:variant?.id??null,variant:variant??null,product:publicProduct}],couponStores:coupons});
  }catch(e){if(e instanceof AuthError)return json({error:e.message},e.status);return json({error:"تعذّر تحميل المنتج"},503);}
}
