import {NextResponse} from "next/server";
import {prisma} from "@/lib/prisma";
import {requireUser,AuthError} from "@/lib/auth";
import {checkoutTiming} from "@/lib/checkout-performance";
export const dynamic="force-dynamic";
export async function GET(){
 const timing=checkoutTiming("nav-counts");
 try{
 const user=await requireUser();timing.mark("auth");
 const [counts]=await prisma.$queryRaw<{cartCount:number;favCount:number}[]>`SELECT (SELECT count(*)::int FROM cart_items WHERE "userId"=${user.id}) AS "cartCount", (SELECT count(*)::int FROM wishlist_items WHERE "userId"=${user.id}) AS "favCount"`;
 timing.mark("counts");
 return NextResponse.json(counts??{cartCount:0,favCount:0},{headers:timing.headers()});
 }catch(e){return NextResponse.json({error:e instanceof AuthError?e.message:"تعذّر تحميل العدادات"},{status:e instanceof AuthError?e.status:503,headers:{"Cache-Control":"private, no-store"}});}
}
