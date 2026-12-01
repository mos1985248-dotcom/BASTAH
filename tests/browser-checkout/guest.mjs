import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { PrismaClient } from "@prisma/client";

assert.equal(process.env.GITHUB_ACTIONS,"true");
const db = new URL(process.env.DATABASE_URL);
assert.equal(db.hostname,"127.0.0.1");
assert.equal(db.port,"5432");
assert.equal(db.pathname,"/guest_test");
assert.equal(db.searchParams.get("schema"),"guest_fixture");
assert.equal(process.env.UPSTASH_REDIS_REST_URL,"http://127.0.0.1:6380");
assert.equal(process.env.GUEST_MOYASAR_ENABLED,"false");
const require = createRequire(process.env.BROWSER_FIXTURE_DEPS + "/package.json");
const base = "http://localhost:3000"; // Match Next.js loopback hostname normalization.

if (process.argv[2] === "redis") {
  // Translate the Upstash REST wire format to a disposable Redis service.
  // No external account, no fabricated quota results.
  const {createClient} = require("redis");
  const redis = createClient({url:"redis://127.0.0.1:6379"});
  redis.on("error",()=>console.error("Fixture Redis unavailable"));
  await redis.connect();
  const server = createServer(async(req,res)=>{
    res.setHeader("Content-Type","application/json");
    try {
      assert.equal(req.headers.authorization,"Bearer fixture-only");
      assert.equal(req.method,"POST");
      let raw="";
      for await(const chunk of req){raw+=chunk;assert.ok(raw.length<=262144);}
      const data=JSON.parse(raw);
      const encode=v=>Array.isArray(v)?v.map(encode):typeof v==="string"&&req.headers["upstash-encoding"]==="base64"?Buffer.from(v).toString("base64"):v;
      const command=async(args)=>{
        assert.ok(Array.isArray(args)&&args.length>0);
        try { return {result:encode(await redis.sendCommand(args.map(String)))}; }
        catch(e){return {error:String(e.message)};}
      };
      if(req.url==="/pipeline") {const results=[];for(const args of data) results.push(await command(args));res.end(JSON.stringify(results));}
      else if(req.url==="/") res.end(JSON.stringify(await command(data)));
      else {res.statusCode=400;res.end(JSON.stringify({error:"unsupported fixture endpoint"}));}
    } catch {res.statusCode=400;res.end(JSON.stringify({error:"invalid fixture request"}));}
  });
  server.listen(6380,"127.0.0.1");
  console.log("Local Redis REST fixture ready");
} else {
  const prisma = new PrismaClient();
  const {chromium} = require("playwright");
  let browser;
  try {
    const user=await prisma.user.create({data:{name:"Browser fixture seller",role:"SELLER"}});
    const store=await prisma.store.create({data:{userId:user.id,nameAr:"بسطة اختبار المتصفح",slug:"browser-checkout-fixture",city:"الرياض",subscription:{create:{bankTransferEnabled:true,bankTransferIban:"SA0000000000000000000000",bankTransferAccountHolder:"Browser fixture",bankTransferBankName:"Fixture bank"}}}});
    await prisma.shippingZone.create({data:{nameAr:"شحن الاختبار",storeId:store.id,regions:["الرياض"],price:15}});
    const product=await prisma.product.create({data:{storeId:store.id,nameAr:"منتج اختبار المتصفح",slug:"browser-product",price:50,quantity:6,status:"ACTIVE",requiresShipping:true}});
    browser=await chromium.launch({headless:true});
    const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    await context.route("**/*",route=>new URL(route.request().url()).origin===base?route.continue():route.abort());
    const page=await context.newPage();
    page.setDefaultTimeout(30000);
    page.on("response",r=>{
      const u=new URL(r.url());
      if(u.origin===base&&u.pathname.startsWith("/api/")) console.log("Browser HTTP",r.request().method(),u.pathname,r.status());
    });
    page.on("pageerror",e=>console.log("Browser script error",e.name));

    const orderIds=[];
    for (const method of ["CASH_ON_DELIVERY","BANK_TRANSFER"]) {
      // The initial HTML shows the purchase button before client auth resolves.
      // buyNow deliberately ignores clicks while userLoading is true.
      // Wait for the actual anonymous auth response and the guest UI transition.
      const authReady=page.waitForResponse(r=>r.url()===base+"/api/auth/me"&&r.request().method()==="GET");
      const productReady=page.waitForResponse(r=>r.url()===base+"/api/products/"+product.id&&r.request().method()==="GET");
      await page.goto(base+"/products/"+product.id,{waitUntil:"domcontentloaded"});
      const [authResponse,productResponse]=await Promise.all([authReady,productReady]);
      assert.equal(authResponse.status(),401,"fixture must be anonymous");
      assert.equal(productResponse.status(),200,"authoritative product read");
      await page.getByRole("heading",{name:"عنوان الشحن",exact:true}).waitFor({state:"detached"});
      console.log("Browser ready: anonymous session and product verified",method);
      const buy=page.getByRole("button",{name:/اشترِ الآن/}).filter({visible:true}).first();
      await buy.click();
      const dialog=page.getByRole("dialog",{name:"الشراء كزائر"});
      await dialog.waitFor();
      const select=dialog.getByLabel("طريقة الدفع");
      await select.waitFor();
      await select.selectOption(method);
      await dialog.getByLabel("الاسم الكامل").fill("زائر اختبار");
      await dialog.getByLabel("الجوال السعودي").fill("0500000000");
      await dialog.getByLabel("المدينة").fill("الرياض");
      await dialog.getByLabel("المنطقة").fill("الرياض");
      await dialog.getByLabel("عنوان التوصيل").fill("شارع اختبار المتصفح");
      const quoted=page.waitForResponse(r=>r.url()===base+"/api/guest-checkout/quote"&&r.request().method()==="POST");
      await dialog.getByRole("button",{name:"احسب تكلفة الطلب"}).click();
      const qr=await quoted;
      if(qr.status()!==200) {
        const h=await qr.request().allHeaders();
        console.log("Quote failure diagnostic",JSON.stringify({origin:h.origin,fetchSite:h["sec-fetch-site"],url:qr.url(),body:await qr.text()}));
      }
      assert.equal(qr.status(),200,"quote response");
      const totals=await qr.json();
      assert.equal(totals.subtotal,50);
      assert.equal(totals.shippingCost,15);
      const confirm=dialog.getByRole("button",{name:method==="BANK_TRANSFER"?"إنشاء الطلب وعرض الحساب البنكي":"تأكيد الطلب",exact:true});
      await confirm.waitFor();
      assert.equal(await confirm.isEnabled(),false,"consent is mandatory");
      await dialog.getByRole("checkbox").check();
      const confirmed=page.waitForResponse(r=>r.url()===base+"/api/guest-checkout/confirm"&&r.request().method()==="POST");
      await confirm.click();
      const cr=await confirmed;
      if(cr.status()!==201) console.log("Confirmation failure diagnostic",await cr.text());
      assert.equal(cr.status(),201,"order creation");
      const order=await cr.json();
      orderIds.push(order.orderId);
      await dialog.getByRole("heading",{name:"تم استلام طلبك"}).waitFor();
      await dialog.getByRole("link",{name:method==="BANK_TRANSFER"?"عرض الحساب البنكي ورفع الإيصال":"تابع طلبك"}).click();
      await page.getByText(order.orderNumber,{exact:true}).waitFor();
      const dbOrder=await prisma.order.findUniqueOrThrow({where:{id:order.orderId}});
      assert.equal(dbOrder.storeId,store.id);
      assert.equal(dbOrder.paymentMethod,method);
      assert.equal(dbOrder.paymentStatus,"PENDING");
      assert.equal(dbOrder.total,totals.total);
      if(method==="BANK_TRANSFER") await page.getByText("البنك: Fixture bank",{exact:true}).waitFor();
      console.log("BROWSER PASS",method,"quote, consent, confirmation, tracking, database");
    }
    assert.equal(await prisma.order.count({where:{storeId:store.id}}),2);
    assert.equal((await prisma.product.findUniqueOrThrow({where:{id:product.id}})).quantity,4);
    const fresh=await browser.newContext();
    await fresh.route("**/*",route=>new URL(route.request().url()).origin===base?route.continue():route.abort());
    const other=await fresh.newPage();
    await other.goto(base+"/guest-order?id="+encodeURIComponent(orderIds[0]));
    await other.getByText("الطلب غير متاح في هذه الجلسة.",{exact:true}).waitFor();
    console.log("BROWSER PASS unrelated session denied; two orders, two stock reservations");
    await fresh.close();
    await context.close();
  } finally {await browser?.close();await prisma.$disconnect();}
}
