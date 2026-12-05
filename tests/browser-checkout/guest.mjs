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
  const {createClient} = require("redis");
  const redis = createClient({url:"redis://127.0.0.1:6379"});
  await redis.connect();
  let browser;
  try {
    const user=await prisma.user.create({data:{name:"Browser fixture seller",role:"SELLER"}});
    const store=await prisma.store.create({data:{userId:user.id,nameAr:"بسطة اختبار المتصفح",nameEn:"Browser fixture stall",publicInfo:{create:{storyEn:"Our fixture stall has a Saudi story.",storyAr:"حكاية البسطة السعودية."}},slug:"browser-checkout-fixture",city:"الرياض",subscription:{create:{bankTransferEnabled:true,bankTransferIban:"SA0000000000000000000000",bankTransferAccountHolder:"Browser fixture",bankTransferBankName:"Fixture bank"}}}});
    await prisma.shippingZone.create({data:{nameAr:"شحن الاختبار",storeId:store.id,regions:["الرياض"],price:15}});
    const collection=await prisma.storeSection.create({data:{storeId:store.id,name:"Handmade collection"}});
    const product=await prisma.product.create({data:{storeId:store.id,storeSectionId:collection.id,nameAr:"منتج اختبار المتصفح",nameEn:"Browser fixture product",slug:"browser-product",price:50,comparePrice:65,quantity:6,status:"ACTIVE",requiresShipping:true,mainImage:"/images/logo-icon.png"}});
    browser=await chromium.launch({headless:true,executablePath:process.env.BASTAH_TEST_CHROMIUM || undefined});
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
    for (const [width,height] of [[320,780],[390,844],[820,1024],[1440,950],[1920,1080]]) {
      const visual=await browser.newContext({viewport:{width,height}});
      await visual.route("**/*",route=>new URL(route.request().url()).origin===base?route.continue():route.abort());
      const layout=await visual.newPage();
      for (const english of width < 360 ? [true] : [false,true]) {
        if (english) {
          await layout.goto(base+"/en/store/"+store.slug,{waitUntil:"domcontentloaded"});
          await layout.getByRole("heading",{name:"Browser fixture stall",exact:true}).waitFor();
          await layout.getByRole("heading",{name:"The story behind the stall"}).waitFor();
          await layout.getByText("Our fixture stall has a Saudi story.",{exact:true}).waitFor();
          await layout.getByRole("heading",{name:"Customer reviews",exact:true}).waitFor();
          assert.equal(await layout.getByRole("link",{name:"Browse products"}).getAttribute("href"),"#products");
          await layout.getByRole("button",{name:"Handmade collection",exact:true}).click();
          const ticket = layout.locator("[data-product-ticket]").first();
          await ticket.waitFor();
          const dimensions = await ticket.evaluate(el => {
            const box = el.getBoundingClientRect();
            const photo = el.querySelector("img")?.getBoundingClientRect();
            const add = el.querySelector("[aria-label^='Add '][aria-label$=' to cart']")?.getBoundingClientRect();
            return { width:box.width, viewport:window.innerWidth, doc:document.documentElement.scrollWidth,
              square:photo && Math.abs(photo.width-photo.height)<1,
              action:add && add.width>=44 && add.height>=44 && add.right<=box.right+1 && add.bottom<=box.bottom+1 };
          });
          assert.ok(dimensions.width>=270 && dimensions.width<=441 && dimensions.doc<=dimensions.viewport+1 && dimensions.square && dimensions.action, "English product card is compact and usable at "+width+"px: "+JSON.stringify(dimensions));
          await layout.getByRole("link",{name:/Browser fixture product/}).first().click();
          await layout.waitForURL(base+"/en/products/"+product.id);
        } else await layout.goto(base+"/products/"+product.id,{waitUntil:"domcontentloaded"});
        await layout.getByRole("heading",{name:english?"Browser fixture product":"منتج اختبار المتصفح",exact:true}).waitFor();
        const zoom=layout.getByRole("button",{name:english?"Zoom product image":"تكبير الصورة",exact:true});
        const frame=await zoom.evaluate(button=>{
          const box=button.parentElement.getBoundingClientRect();
          return {w:box.width,h:box.height,body:document.documentElement.scrollWidth,viewport:innerWidth};
        });
        assert.ok(Math.abs(frame.w/frame.h-4/3)<.025,"the product frame should be 4:3");
        assert.ok(frame.body<=frame.viewport+1,`no horizontal overflow: ${english?"EN":"AR"} at ${width}px (${frame.body}/${frame.viewport})`);
        await zoom.click();
        await layout.getByRole("dialog",{name:english?/Enlarged image/:/تكبير صورة/}).waitFor();
        await layout.keyboard.press("Escape");
      }
      await visual.close();
    }
    for (const [english,method] of [[false,"CASH_ON_DELIVERY"],[false,"BANK_TRANSFER"],[true,"CASH_ON_DELIVERY"],[true,"BANK_TRANSFER"]]) {
      // Each case simulates a separate buyer without sharing the earlier fixtures’ quota.
      // This is the disposable, loopback-only service guarded at script startup.
      await redis.flushDb();
      // The initial HTML shows the purchase button before client auth resolves.
      // buyNow deliberately ignores clicks while userLoading is true.
      // Wait for the actual anonymous auth response and the guest UI transition.
      const authReady=page.waitForResponse(r=>r.url()===base+"/api/auth/me"&&r.request().method()==="GET");
      const productReady=page.waitForResponse(r=>r.url()===base+"/api/products/"+product.id&&r.request().method()==="GET");
      await page.goto(base+(english?"/en":"")+"/products/"+product.id,{waitUntil:"domcontentloaded"});
      const [authResponse,productResponse]=await Promise.all([authReady,productReady]);
      assert.equal(authResponse.status(),401,"fixture must be anonymous");
      assert.equal(productResponse.status(),200,"authoritative product read");
      await page.getByRole("heading",{name:"عنوان الشحن",exact:true}).waitFor({state:"detached"});
      console.log("Browser ready: anonymous session and product verified",method);
      const buy=page.getByRole("button",{name:english?"Buy now":/اشترِ الآن/}).first();
      const viaCart = english && method === "CASH_ON_DELIVERY";
      if (viaCart) {
        await page.getByRole("button",{name:"Add to cart",exact:true}).first().click();
        await page.getByRole("link",{name:"View cart",exact:true}).click();
        await page.waitForURL(base+"/en/cart");
        await page.getByRole("heading",{name:"Browser fixture stall",exact:true}).waitFor();
        await page.getByRole("button",{name:"Delivery and guest checkout",exact:true}).click();
      } else if(english) {
        await buy.click();
        await page.getByRole("dialog",{name:"Choose how to check out"}).getByRole("button",{name:"Continue as a guest"}).click();
      } else {
        await page.getByRole("button",{name:/اشترِ الآن/}).filter({visible:true}).first().click();
        const choice=page.getByRole("dialog",{name:"اختر طريقة الشراء"});
        await choice.getByRole("button",{name:/الشراء كزائر/}).click();
      }
      const dialog=viaCart?page.locator("form").filter({has:page.getByRole("heading",{name:"Guest checkout",exact:true})}):page.getByRole("dialog",{name:english?"Guest checkout":"الشراء كزائر"});
      await dialog.waitFor();
      const select=dialog.getByLabel(english?"Payment method":"طريقة الدفع");
      await select.waitFor();
      await select.selectOption(method);
      await dialog.getByLabel(english?"Full name":"الاسم الكامل").fill("زائر اختبار");
      await dialog.getByLabel(english?"Saudi mobile number":"الجوال السعودي").fill("0500000000");
      await dialog.getByLabel(english?"City":"المدينة").fill(english?"Riyadh":"الرياض");
      await dialog.getByLabel(english?"Region":"المنطقة").fill(english?"Riyadh":"الرياض");
      await dialog.getByLabel(english?"Delivery address":"عنوان التوصيل").fill("شارع اختبار المتصفح");
      const quoted=page.waitForResponse(r=>r.url()===base+"/api/guest-checkout/quote"&&r.request().method()==="POST");
      await dialog.getByRole("button",{name:english?"Calculate order total":"احسب تكلفة الطلب"}).click();
      const qr=await quoted;
      if(qr.status()!==200) {
        const h=await qr.request().allHeaders();
        console.log("Quote failure diagnostic",JSON.stringify({origin:h.origin,fetchSite:h["sec-fetch-site"],url:qr.url(),body:await qr.text()}));
      }
      assert.equal(qr.status(),200,"quote response");
      const totals=await qr.json();
      assert.equal(totals.subtotal,50);
      assert.equal(totals.shippingCost,15);
      const confirm=dialog.getByRole("button",{name:english?(method==="BANK_TRANSFER"?"Place order and view bank details":"Confirm order"):(method==="BANK_TRANSFER"?"إنشاء الطلب وعرض الحساب البنكي":"تأكيد الطلب"),exact:true});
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
      const result=english?page:dialog;
      await result.getByRole("heading",{name:english?"Order received":"تم استلام طلبك"}).waitFor();
      await result.getByRole("link",{name:english?(method==="BANK_TRANSFER"?"View bank details and upload receipt":"Track your order"):(method==="BANK_TRANSFER"?"عرض الحساب البنكي ورفع الإيصال":"تابع طلبك")}).click();
      assert.equal(new URL(page.url()).pathname,english?"/en/guest-order":"/guest-order");
      await page.getByText(order.orderNumber,{exact:true}).waitFor();
      if (english) await page.getByRole("link",{name:"Browser fixture product",exact:true}).waitFor();
      const dbOrder=await prisma.order.findUniqueOrThrow({where:{id:order.orderId},include:{items:true}});
      assert.equal(dbOrder.items[0].nameEn,"Browser fixture product");
      assert.equal(dbOrder.storeId,store.id);
      assert.equal(dbOrder.paymentMethod,method);
      assert.equal(dbOrder.paymentStatus,"PENDING");
      assert.equal(dbOrder.total,totals.total);
      if(method==="BANK_TRANSFER") await page.getByText(english?"Bank: Fixture bank":"البنك: Fixture bank",{exact:true}).waitFor();
      console.log("BROWSER PASS",english?"EN":"AR",method,"quote, consent, confirmation, tracking, database");
    }
    assert.equal(await prisma.order.count({where:{storeId:store.id}}),4);
    assert.equal((await prisma.product.findUniqueOrThrow({where:{id:product.id}})).quantity,2);
    const fresh=await browser.newContext();
    await fresh.route("**/*",route=>new URL(route.request().url()).origin===base?route.continue():route.abort());
    const other=await fresh.newPage();
    await other.goto(base+"/guest-order?id="+encodeURIComponent(orderIds[0]));
    await other.getByText("الطلب غير متاح في هذه الجلسة.",{exact:true}).waitFor();
    console.log("BROWSER PASS unrelated session denied; four orders, four stock reservations");
    await fresh.close();

    // Gateway return UI only. All provider requests stay off; intercept the status check.
    let verified = false;
    const simulatedId = orderIds[2];
    await page.route("**/api/guest-checkout/status?id="+encodeURIComponent(simulatedId),route=>route.fulfill({json:{
      orderNumber:"TEST-RETURN", paymentMethod:"CREDIT_CARD", paymentStatus:verified?"PAID":"PENDING",
      status:verified?"CONFIRMED":"PENDING",total:65,items:[{productId:product.id,nameAr:"منتج الاختبار",nameEn:"Browser fixture product",quantity:1}]
    }}));
    await page.route("**/api/guest-checkout/payment",route=>{
      assert.deepEqual(route.request().postDataJSON(),{id:simulatedId,start:false,locale:"en"});
      assert.equal(verified,false,"only one verification on return");
      verified=true;
      return route.fulfill({json:{paymentStatus:"PAID"}});
    });
    await page.goto(base+"/en/guest-order?id="+encodeURIComponent(simulatedId)+"&paymentReturn=1");
    await page.getByText("Payment confirmed.",{exact:true}).waitFor();
    console.log("BROWSER PASS English hosted return requests verification without a new payment");
    await context.close();
  } finally {await browser?.close();await redis.quit();await prisma.$disconnect();}
}
