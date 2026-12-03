// Browser-to-database onboarding test. Run on the local fixture app, with
// fixtures/seller-auth.mjs listening on 127.0.0.1:54321 instead of Supabase.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { PrismaClient } from "@prisma/client";

const database=new URL(process.env.DATABASE_URL);
assert.equal(database.hostname,"127.0.0.1");
assert.equal(database.pathname,"/seller_setup_test");
const base="http://localhost:3000";
const db=new PrismaClient();
const {chromium}=createRequire(process.env.BROWSER_FIXTURE_DEPS+"/package.json")("playwright");
let browser;

try{
  await db.subscriptionPlanConfig.create({data:{plan:"FREE",nameAr:"بداية",priceMonthly:0,priceYearly:0,maxProducts:3}});
  const category=await db.category.create({data:{slug:"fixture-crafts",nameAr:"حرف يدوية",nameEn:"Handicrafts",isActive:true}});
  browser=await chromium.launch({executablePath:process.env.BASTAH_TEST_CHROMIUM||undefined});

  for(const width of [390,1440]){
    const page=await browser.newPage({viewport:{width,height:900},reducedMotion:"reduce"});
    page.setDefaultTimeout(11000);
    await page.addInitScript(()=>sessionStorage.setItem("bastah.munira.welcome.v1","1"));
    await page.route("**/*",route=>{
      const origin=new URL(route.request().url()).origin;
      return [base,"http://127.0.0.1:54321"].includes(origin)?route.continue():route.abort();
    });
    const go=path=>page.goto(base+path,{waitUntil:"domcontentloaded"});
    const on=pathname=>page.waitForURL(url=>url.pathname===pathname);
    const email="seller-"+width+"@example.test";
    await go("/en/seller/products/new");
    await on("/en/login");
    assert.equal(new URL(page.url()).searchParams.get("redirect"),"/en/seller/products/new");

    await go("/en/register?role=seller");
    assert.ok(await page.getByRole("radio",{name:/^Seller/}).isChecked());
    await page.getByLabel("Full name",{exact:true}).fill("Fixture seller "+width);
    await page.getByLabel("Saudi mobile number",{exact:true}).fill(width===390?"0512345390":"0512345440");
    await page.getByLabel("Email address",{exact:true}).fill(email);
    await page.getByLabel("Password (at least 8 characters)",{exact:true}).filter({visible:true}).fill("fixture-password");
    await page.getByRole("button",{name:"Create account",exact:true}).click();
    await on("/en/account/terms");
    await page.getByRole("checkbox",{name:/I have read/}).check();
    await page.getByRole("button",{name:"Confirm acceptance",exact:true}).click();
    await page.getByRole("link",{name:"Continue to seller dashboard",exact:true}).click();
    await on("/en/seller");
    const user=await db.user.findUniqueOrThrow({where:{email}});
    assert.equal(user.role,"SELLER");
    assert.equal(await db.termsAcceptance.count({where:{userId:user.id}}),1);

    await page.getByRole("link",{name:"Open your stall",exact:true}).click();
    await on("/en/seller/create-stall");
    await page.getByLabel("Stall name",{exact:true}).fill("Fixture Souk "+width);
    await page.getByLabel("City",{exact:true}).fill("Riyadh");
    await page.getByLabel("Stall WhatsApp number",{exact:true}).fill(width===390?"0512346390":"0512346440");
    await page.getByLabel("Short description (optional)",{exact:true}).fill("Handmade gifts in Riyadh.");
    await page.getByRole("button",{name:"Open my stall",exact:true}).click();
    await on("/en/seller");
    const stall=await db.store.findUniqueOrThrow({where:{userId:user.id},include:{subscription:true}});
    assert.equal(stall.subscription.plan,"FREE");
    assert.equal(stall.whatsapp,width===390?"+966512346390":"+966512346440");
    assert.ok(!await page.getByRole("navigation",{name:"Mobile navigation"}).count());
    assert.equal(await page.getByRole("link",{name:"View your public stall"}).getAttribute("href"),"/en/store/"+encodeURIComponent(stall.slug));

    const fillProduct=async(name)=>{
      await page.getByLabel("Product name (English)",{exact:true}).fill(name);
      await page.getByLabel("Short description (English, optional)",{exact:true}).fill("Made by hand in Riyadh.");
      await page.getByLabel("Price (SAR)",{exact:true}).fill("28.50");
      await page.getByLabel("Stock quantity",{exact:true}).fill("5");
    };
    await page.getByRole("link",{name:"Add a product",exact:true}).click();
    await on("/en/seller/products/new");
    const title="Fixture craft "+width;
    await fillProduct(title);
    await page.getByRole("button",{name:"Publish product"}).click();
    await page.getByRole("alert").filter({hasText:"Choose a marketplace category"}).waitFor();
    assert.equal(await db.product.count({where:{storeId:stall.id}}),0);
    await page.getByLabel("Marketplace category",{exact:true}).selectOption(category.id);
    await page.getByRole("button",{name:"Publish product"}).click();
    await on("/en/seller/products");
    await page.getByText(title,{exact:true}).waitFor();
    const product=await db.product.findFirstOrThrow({where:{storeId:stall.id,nameEn:title}});
    assert.equal(product.status,"ACTIVE");
    assert.equal(product.nameAr,title);
    assert.equal(product.price,28.5);
    assert.equal(product.quantity,5);

    await page.getByRole("link",{name:"Add a product",exact:true}).click();
    await fillProduct("Fixture draft "+width);
    await page.getByRole("button",{name:"Save draft"}).click();
    await on("/en/seller/products");
    const draft=await db.product.findFirstOrThrow({where:{storeId:stall.id,status:"DRAFT"}});
    assert.equal(draft.nameEn,"Fixture draft "+width);
    const publicResult=await page.request.get(base+"/api/products?storeId="+stall.id+"&locale=en");
    assert.equal(publicResult.status(),200);
    assert.deepEqual((await publicResult.json()).products.map(item=>item.id),[product.id]);
    await go("/en/store/"+encodeURIComponent(stall.slug));
    await page.getByText(title,{exact:true}).first().waitFor();
    assert.equal(await page.getByText(draft.nameEn,{exact:true}).count(),0);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    await page.close();
  }
  console.log("Seller onboarding passed at 390 and 1440px with real local DB writes: signup, terms, free stall, publish, draft, and public visibility.");
}finally{
  await browser?.close();
  await db.$disconnect();
}
