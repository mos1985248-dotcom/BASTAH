// Run against the isolated Next app on localhost:3000 and PostgreSQL /translation_test.
// Run fixtures/public-translation-redis.cjs on :9380, set UPSTASH_REDIS_REST_URL
// to its loopback URL, set UPSTASH_REDIS_REST_TOKEN and MUNIRA_OPENROUTER_API_KEY
// to fixture-only, and preload fixtures/public-translation-provider.cjs using NODE_OPTIONS.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { PrismaClient } from "@prisma/client";

const db = new URL(process.env.DATABASE_URL);
assert.equal(db.hostname,"127.0.0.1");
assert.equal(db.pathname,"/translation_test");
const origin = "http://localhost:3000";
const dbClient = new PrismaClient();
const { chromium } = createRequire(process.env.BROWSER_FIXTURE_DEPS + "/package.json")("playwright");
let browser;
const [seller,second] = await Promise.all([
  dbClient.user.create({ data:{role:"SELLER",name:"Fixture public owner"} }),
  dbClient.user.create({ data:{role:"SELLER",name:"Fixture expired owner"} }),
]);
try {
  await dbClient.muniraModel.create({data:{
    provider:"openrouter",model:"fixture/translation:free",apiKeyEnc:"server:MUNIRA_OPENROUTER_API_KEY",enabled:true,freeVerified:true,priority:1,
  }});
  const store=await dbClient.store.create({data:{
    userId:seller.id,slug:"translation-fixture",nameAr:"بسطة الترجمة",nameEn:"Translation Fixture Stall",
    shortDesc:"نبذة البسطة الاختبارية",city:"الرياض",status:"ACTIVE",subscription:{create:{status:"ACTIVE"}},
    publicInfo:{create:{storyAr:"قصة البسطة الاختبارية"}},
    products:{create:[
      {slug:"translated-fixture",nameAr:"اسم منتج الحرفة",shortDescAr:"وصف منتج الحرفة",status:"ACTIVE",quantity:3,price:20},
      {slug:"authored-fixture",nameAr:"عنوان لا يترجم من عند التاجر",nameEn:"Seller-authored title",
        shortDescAr:"نص لا يترجم من عند التاجر",shortDescEn:"Seller-authored excerpt",status:"ACTIVE",quantity:3,price:25},
      {slug:"private-fixture",nameAr:"مسودة خاصة جدا",shortDescAr:"الوصف الخاص",status:"DRAFT",quantity:3,price:25},
    ]},
  }});
  await dbClient.store.create({data:{
    userId:second.id,slug:"translation-expired",nameAr:"محتوى غير متاح",shortDesc:"هذه النبذة غير قابلة للنشر",
    status:"ACTIVE",subscription:{create:{status:"EXPIRED"}},
  }});
  browser=await chromium.launch({executablePath:process.env.BASTAH_TEST_CHROMIUM || undefined});
  const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:"reduce"});
  await page.addInitScript(()=>sessionStorage.setItem("bastah.munira.welcome.v1","1"));
  await page.route("**/*", route=>{
    const url=new URL(route.request().url());
    if(url.origin!==origin)return route.abort();
    if(url.pathname==="/api/subscription/plans")return route.fulfill({json:{plans:[
      {plan:"FREE",nameAr:"بداية",priceMonthly:0,priceYearly:0,maxProducts:3},
      {plan:"STARTER",nameAr:"نمو",priceMonthly:49,priceYearly:470,maxProducts:20},
      {plan:"GROWTH",nameAr:"أنطلاق",priceMonthly:99,priceYearly:950,maxProducts:50},
      {plan:"PRO",nameAr:"اذدهر",priceMonthly:199,priceYearly:1910,maxProducts:null},
    ]}});
    return route.continue();
  });
  const goto = path=>page.goto(origin+path,{waitUntil:"domcontentloaded"});
  const publicPath="/en/store/translation-fixture";
  const hasText=async text=>{
    for(let attempt=0;attempt<3;attempt++){
      try{await page.getByText(text,{exact:true}).first().waitFor({timeout:2500});return;}catch{if(attempt<2)await goto(publicPath);}
    }
    assert.fail("Missing shopper-facing text: "+text);
  };
  const expired=await goto("/en/store/translation-expired");
  assert.equal(expired.status(),404);
  const visible=await goto(publicPath);
  assert.equal(visible.status(),200);
  for(const text of ["Fixture stall bio","Fixture stall story","Craft product fixture","Craft product excerpt","Seller-authored title","Seller-authored excerpt"]) await hasText(text);
  assert.equal(await page.getByText("مسودة خاصة جدا",{exact:true}).count(),0);
  await dbClient.store.update({where:{id:store.id},data:{shortDesc:"النبذة الجديدة للاختبار"}});
  await dbClient.storePublicInfo.update({where:{storeId:store.id},data:{storyEn:"Seller-authored stall story"}});
  await goto(publicPath);
  await hasText("Updated fixture stall bio");
  await hasText("Seller-authored stall story");
  await goto("/store/translation-fixture");
  await page.getByText("النبذة الجديدة للاختبار",{exact:true}).first().waitFor();
  assert.equal(await page.getByText("Updated fixture stall bio",{exact:true}).count(),0);
  await goto("/en");
  const plans=page.locator("#seller-plans");
  for(const name of ["Beginning","Growth","Launch","Prosperity"]) await plans.getByRole("heading",{name,exact:true}).waitFor();
  assert.doesNotMatch(await plans.innerText(), /\p{Script=Arabic}/u);
  await goto("/");
  const placeholder="ابحث عن منتج، بسطة أو تصنيف...";
  await page.getByPlaceholder(placeholder).first().waitFor();
  assert.equal(await page.getByPlaceholder("ابحث عن منتج، متجر أو تصنيف...").count(),0);
  assert.equal(await page.locator("footer").getByRole("link",{name:"English",exact:true}).count(),0);
  assert.ok(await page.locator("header").getByRole("link",{name:"English",exact:true}).isVisible());
  await page.setViewportSize({width:390,height:830});
  await page.getByRole("button",{name:"البحث",exact:true}).click();
  await page.getByPlaceholder(placeholder).filter({visible:true}).waitFor();
  await page.getByRole("button",{name:"فتح القائمة"}).click();
  await page.getByRole("link",{name:"English (EN)",exact:true}).waitFor();
  console.log("English public storefront: automatic bio, story, product title and excerpt, seller-authored English, and visibility. Arabic search and language selector also passed.");
} finally {
  await browser?.close();
  await dbClient.$disconnect();
}
