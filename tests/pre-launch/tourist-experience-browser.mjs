import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { randomUUID } from "node:crypto";
import { PrismaClient } from "@prisma/client";

const db = new URL(process.env.DATABASE_URL);
assert.equal(db.hostname, "127.0.0.1");
assert.equal(db.pathname, "/guest_test");
assert.equal(db.searchParams.get("schema"), "guest_fixture");
const require = createRequire(process.env.BROWSER_FIXTURE_DEPS + "/package.json");
const { chromium } = require("playwright");
const base = "http://localhost:3000";

const prisma = new PrismaClient();
let browser;
let user;
let store;
let category;
let literalStore;
let literalSeller;
try {
  user = await prisma.user.create({ data:{name:"Local tourist fixture",role:"SELLER"} });
  store = await prisma.store.create({ data:{
    userId:user.id, nameAr:"تمور من القصيم", nameEn:"Qassim Dates Fixture",
    slug:`تمور-${randomUUID().slice(0,8)}`, city:"بريدة", coverImage:"/images/categories/dates.webp",
    isVerified:true, subscription:{create:{status:"ACTIVE"}},
  } });
  literalSeller = await prisma.user.create({data:{name:"Local literal-name fixture",role:"SELLER"}});
  literalStore = await prisma.store.create({data:{userId:literalSeller.id,nameAr:"نكهة البيت",slug:`نكهة-البيت-${randomUUID().slice(0,8)}`,city:"حائل",subscription:{create:{status:"ACTIVE"}}}});
  category = await prisma.category.create({ data:{nameAr:"هدايا سعودية",nameEn:"Saudi gifts fixture",slug:`saudi-gifts-${randomUUID().slice(0,8)}`,image:"/images/categories/dates.webp",sortOrder:-10} });
  browser = await chromium.launch({headless:true, executablePath:process.env.BASTAH_TEST_CHROMIUM || undefined});
  for (const [width,height] of [[390,844],[820,1024],[1440,950]]) {
    const page = await browser.newPage({viewport:{width,height},reducedMotion:"reduce"});
    // Bypass the anonymous 15-second store-list cache for fresh local fixtures.
    await page.context().addCookies([{name:"tourist-fixture",value:"1",url:base}]);
    await page.route("**/*", route=>new URL(route.request().url()).origin===base?route.continue():route.abort());
    await page.route("**/api/subscription/plans",route=>route.fulfill({json:{plans:[
      {plan:"FREE",nameAr:"بداية",priceMonthly:0,priceYearly:0,maxProducts:3,featuresAr:[]},
      {plan:"STARTER",nameAr:"نمو",priceMonthly:49,priceYearly:490,maxProducts:20,featuresAr:[]},
      {plan:"GROWTH",nameAr:"انطلاق",priceMonthly:99,priceYearly:990,maxProducts:50,featuresAr:[]},
      ...(width===820?[{plan:"BLOSSOMS",nameAr:"أزهار",priceMonthly:149,priceYearly:1490,maxProducts:75,featuresAr:[]}]:[]),
      {plan:"PRO",nameAr:"ازدهار",priceMonthly:199,priceYearly:1990,maxProducts:null,featuresAr:[]},
    ]}}));
    await page.goto(base+"/en",{waitUntil:"domcontentloaded"});
    await page.getByRole("heading",{level:1,name:"A little of Saudi Arabia to take home."}).waitFor();
    const launcher = page.getByRole("button",{name:"Ask Munira",exact:true});
    const portrait = launcher.locator("img");
    await portrait.waitFor();
    await page.waitForFunction(()=>document.querySelector("#public-munira-launch img")?.naturalWidth>0);
    assert.ok(await portrait.evaluate(image=>image.complete && image.naturalWidth>0), "Munira’s portrait is visible");
    if (width === 1440) {
      let requestedLocale;
      await page.route("**/api/public/munira", async route=>{
        requestedLocale=route.request().postDataJSON().locale;
        await route.fulfill({json:{text:"Delivery depends on the stall and your address.",links:[{href:"/en/shipping-policy",label:"Delivery and pickup"}]}});
      });
      await launcher.click();
      const dialog=page.getByRole("dialog",{name:"Ask Munira",exact:true});
      await dialog.getByRole("button",{name:"How does delivery work?",exact:true}).click();
      await dialog.getByText("Delivery depends on the stall and your address.",{exact:true}).waitFor();
      assert.equal(requestedLocale,"en");
      assert.equal(await dialog.getByRole("link",{name:"Delivery and pickup",exact:true}).getAttribute("href"),"/en/shipping-policy");
      await dialog.getByRole("button",{name:"Close chat",exact:true}).click();
      await dialog.waitFor({state:"hidden"});
    }
    const heroGuide = page.getByRole("link",{name:"Shopping while visiting?",exact:true});
    await heroGuide.click();
    assert.equal(new URL(page.url()).hash,"#visiting");
    await page.getByRole("heading",{name:"Shopping while visiting Saudi Arabia?",exact:true}).waitFor();
    for (const label of ["Daftari","Pricing","Inventory","Munira for sellers"]) await page.getByRole("heading",{name:label,exact:true}).waitFor();
    assert.equal(await page.getByRole("link",{name:"Read the delivery guide",exact:true}).getAttribute("href"),"/en/shipping-policy");
    assert.ok(await page.evaluate(()=>document.querySelector("#visiting").getBoundingClientRect().top < document.querySelector("#english-merchant-tools").getBoundingClientRect().top));
    await page.getByRole("link",{name:/Saudi gifts fixture/}).waitFor();
    for (const name of ["Beginning","Growth","Launch","Prosperity"]) await page.getByRole("heading",{name,exact:true}).waitFor();
    assert.equal(await page.getByRole("link",{name:"See full details for Launch",exact:true}).getAttribute("href"),"/en/pricing#plan-growth");
    const plansPosition=await page.evaluate(()=>["english-merchant-tools","seller-plans","journal-intro"].map(id=>document.getElementById(id).getBoundingClientRect().top));
    assert.ok(plansPosition[0]<plansPosition[1]&&plansPosition[1]<plansPosition[2],"seller plans follow tools, before the journal");
    const cards=await page.locator("#seller-plans article").evaluateAll(items=>items.map(item=>({x:item.getBoundingClientRect().x,y:item.getBoundingClientRect().y,width:item.getBoundingClientRect().width})));
    assert.equal(cards.length,width===820?5:4);
    assert.ok(cards.every(c=>Math.abs(c.width-cards[0].width)<1));
    if(width===820) assert.ok(Math.abs(cards.at(-1).x + cards.at(-1).width/2 - width/2)<1,"five-tier tablet layout centers the final card");
    if(width>=960) assert.ok(cards.every(c=>Math.abs(c.y-cards[0].y)<1),"all four plans align on desktop");
    const lane=page.getByRole("group",{name:"Souk walkway",exact:true});
    await lane.waitFor();
    const geometry = await lane.evaluate(element => {
      const style = getComputedStyle(element);
      return { display:style.display, direction:style.direction, tracks:style.gridTemplateColumns.split(" ").length,
        tiled:getComputedStyle(element,"::before").backgroundImage.includes("repeating-conic-gradient") };
    });
    assert.deepEqual(geometry,{display:"grid",direction:"ltr",tracks:width<768?2:width<1024?3:5,tiled:true});
    const homeSign=page.getByText("Welcome to our souk",{exact:true}).filter({visible:true});
    assert.equal(await homeSign.count(),1);
    assert.ok(await homeSign.evaluate(sign=>{
      const b=sign.getBoundingClientRect(),g=sign.parentElement.getBoundingClientRect();
      return Math.abs(b.left+b.width/2-g.left-g.width/2)<1;
    }),"the home welcome sign is centered in both mobile and desktop arches");
    await lane.getByRole("link",{name:"Explore Flavor of Home",exact:true}).waitFor();
    const shop = lane.getByRole("link",{name:/Qassim Dates Fixture/});
    await shop.waitFor({timeout:10000}).catch(async error=>{
      throw new Error("Fixture shop was not shown: "+(await page.locator("#souk").innerText()),{cause:error});
    });
    assert.match(await shop.innerText(),/Buraidah/);
    assert.equal(await shop.locator('[aria-label="Verified stall"]').count(),1);
    assert.doesNotMatch(await shop.innerText(),/New stall/);
    const bounds=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,viewport:innerWidth}));
    assert.ok(bounds.scroll<=bounds.viewport+1,`layout overflow at ${width}`);
    await shop.click();
    await page.getByRole("heading",{level:1,name:/^Qassim Dates Fixture(?: Verified stall)?$/}).waitFor();
    assert.match(new URL(page.url()).pathname,/^\/en\/store\//);
    let arabicMarketGeometry;
    for (const english of [false,true]) {
      await page.goto(base+(english?"/en":"")+"/marketplace?view=stores",{waitUntil:"domcontentloaded"});
      await page.getByRole("heading",{level:1,name:english?"Shop from Saudi homes":"تسوّق من بيوت سعودية",exact:true}).waitFor();
      const aisle = page.locator("[data-stall-walkway-grid]").filter({visible:true});
      const card = aisle.getByRole("link",{name:english?"Explore Qassim Dates Fixture":"ادخل بسطة تمور من القصيم",exact:true});
      await card.waitFor();
      assert.equal(new URL(await card.getAttribute("href"),base).pathname,(english?"/en":"")+"/store/"+encodeURIComponent(store.slug));
      const layout = await aisle.evaluate((grid) => {
        const css=getComputedStyle(grid);
        const walkway=grid.closest("[data-stall-walkway]");
        const sign=[...walkway.querySelectorAll("svg + div")].find(el=>el.getBoundingClientRect().width>0);
        const b=sign.getBoundingClientRect(),g=sign.parentElement.getBoundingClientRect();
        return {
          trackCount: css.gridTemplateColumns.split(" ").length,
          tiled: getComputedStyle(grid,"::before").backgroundImage.includes("repeating-conic-gradient"),
          shell: getComputedStyle(walkway).backgroundImage.includes("linear-gradient"),
          centered: Math.abs(b.left+b.width/2-g.left-g.width/2)<1,
          columns: css.direction,
        };
      });
      assert.equal(layout.columns,english?"ltr":"rtl");
      const {columns,...visual}=layout;
      assert.ok(visual.tiled&&visual.shell&&visual.centered,"arch sign, tile runner and walkway frame");
      if(english) assert.deepEqual(visual,arabicMarketGeometry,"same standalone walkway in English and Arabic");
      else arabicMarketGeometry=visual;
      if (process.env.BASTAH_SCREENSHOTS && [390,1440].includes(width)) {
        await aisle.scrollIntoViewIfNeeded();
        await page.screenshot({path:`${process.env.BASTAH_SCREENSHOTS}/market-${english?"en":"ar"}-${width}.jpg`});
      }
    }
    await page.close();
  }
  const arabic = await browser.newPage({viewport:{width:1440,height:950}});
  await arabic.goto(base+"/blog",{waitUntil:"domcontentloaded"});
  const avatar = arabic.getByRole("button",{name:"اسأل منيرة",exact:true}).locator("img");
  await avatar.waitFor();
  await arabic.waitForFunction(()=>document.querySelector("#public-munira-launch img")?.naturalWidth>0);
  assert.ok(await avatar.evaluate(im=>im.complete && im.naturalWidth>0));
  await arabic.close();
  console.log("Tourist homepage, shop navigation and English/Arabic Munira portrait passed; English chat UI used the local mock.");
} finally {
  await browser?.close();
  if (category) await prisma.category.delete({where:{id:category.id}});
  if (store) {
    await prisma.storeSubscription.deleteMany({where:{storeId:store.id}});
    await prisma.store.delete({where:{id:store.id}});
  }
  if (literalStore) {
    await prisma.storeSubscription.deleteMany({where:{storeId:literalStore.id}});
    await prisma.store.delete({where:{id:literalStore.id}});
  }
  if (literalSeller) await prisma.user.delete({where:{id:literalSeller.id}});
  if (user) await prisma.user.delete({where:{id:user.id}});
  await prisma.$disconnect();
}
