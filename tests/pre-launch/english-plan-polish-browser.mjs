import assert from "node:assert/strict";
import { createRequire } from "node:module";

const base = new URL(process.env.BASTAH_TEST_URL || "http://localhost:3000");
assert.ok(["localhost", "127.0.0.1"].includes(base.hostname));
const require = createRequire(process.env.BROWSER_FIXTURE_DEPS + "/package.json");
const { chromium } = require("playwright");
const browser = await chromium.launch({ executablePath:process.env.BASTAH_TEST_CHROMIUM || undefined });
const plans = [
  {plan:"FREE", nameAr:"بداية", priceMonthly:0, priceYearly:0, maxProducts:3, muniraTrialMessages:10},
  {plan:"STARTER", nameAr:"نمو", priceMonthly:49, priceYearly:470, maxProducts:20, hasDaftari:true},
  {plan:"GROWTH", nameAr:"انطلاق", priceMonthly:99, priceYearly:950, maxProducts:50, hasDaftari:true, badgeAr:"الأكثر شعبية", muniraMonthlyMessages:100, muniraMonthlyImages:50},
  {plan:"PRO", nameAr:"ازدهار", priceMonthly:199, priceYearly:1910, maxProducts:null, hasDaftari:true, hasCustomDomain:true, hasPrioritySupport:true},
];
try {
  for (const width of [390,820,1024,1440,1920]) {
    const page = await browser.newPage({ viewport:{width,height:950}, reducedMotion:"reduce" });
    await page.route("**/*", route => new URL(route.request().url()).origin === base.origin ? route.continue() : route.abort());
    await page.route("**/api/subscription/plans", route => route.fulfill({json:{plans}}));
    await page.goto(new URL(width>=1024?"/marketplace?view=stores":"/marketplace",base).href,{waitUntil:"domcontentloaded"});
    const top = page.locator("header").first();
    const en = top.getByRole("link",{name:"English",exact:true});
    await en.waitFor();
    assert.equal(await en.count(),1,"one change-language button in the header");
    const oldBox = await en.boundingBox();
    if (width >= 1024) {
      const search = top.getByRole("button",{name:"بحث",exact:true});
      const searchBox = await search.boundingBox();
      const gap = searchBox.x - (oldBox.x + oldBox.width);
      assert.ok(gap >= 0 && gap <= 16 && oldBox.height >= 44,
        "desktop English switch is immediately to the left of the Arabic search button");
      assert.ok(Math.abs(oldBox.y + oldBox.height / 2 - searchBox.y - searchBox.height / 2) <= 2);
      const shoppingCart = top.getByRole("link",{name:/سلة التسوق/}).first();
      const cartBox = await shoppingCart.boundingBox();
      assert.ok(cartBox.x + cartBox.width <= oldBox.x,"the language switch sits between the cart and search");
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      await en.click();
      await page.waitForURL(url => url.pathname === "/en/marketplace" && url.searchParams.get("view")==="stores");
      const replacement = page.locator("header").getByRole("link",{name:"العربية",exact:true});
      await replacement.waitFor();
      const newBox = await replacement.boundingBox();
      assert.ok(newBox.x > width/2,"the English header keeps its Arabic switch on the right");
    } else {
      assert.ok(oldBox.height < 44,"mobile/tablet control remains in the top strip");
    }
    if (width >= 1024) {
      await page.goto(new URL("/",base).href,{waitUntil:"domcontentloaded"});
      const homeTop = page.locator("header").first();
      const gap = await homeTop.evaluate(header => {
        const language = [...header.querySelectorAll('a[aria-label="English"]')].find(el=>el.getClientRects().length).getBoundingClientRect();
        const search = header.querySelector('button[aria-label="بحث"]').getBoundingClientRect();
        return search.left - language.right;
      });
      assert.ok(gap >= 0 && gap <= 16,`Arabic homepage shows the switch just left of search at ${width}: ${gap}`);
      await homeTop.getByRole("textbox",{name:"البحث",exact:true}).fill("تمر");
      await homeTop.getByRole("button",{name:"بحث",exact:true}).click();
      await page.waitForURL(url => url.pathname === "/marketplace" && url.searchParams.get("search") === "تمر");
    }
    await page.goto(new URL("/en",base).href,{waitUntil:"domcontentloaded"});
    const plansSection=page.locator("#seller-plans");
    for (const name of ["Beginning","Growth","Launch","Prosperity"]) await plansSection.getByRole("heading",{name,exact:true}).waitFor();
    const cards = plansSection.locator("article");
    assert.equal(await cards.count(),4);
    for (const card of await cards.all()) assert.equal(await card.locator("ul li").count(),4,"home shows only four key facts");
    const popular=plansSection.locator('article[data-popular="true"]');
    assert.equal(await popular.count(),1);
    assert.ok(await popular.getByText("Most popular",{exact:true}).isVisible());
    assert.ok(await popular.getByText("SAR 99 / month",{exact:true}).isVisible());
    assert.equal(await popular.evaluate(el=>getComputedStyle(el).backgroundColor),"rgb(34, 70, 52)");
    const portrait = page.locator('article[aria-labelledby="munira-sellers-title"]');
    await portrait.getByRole("heading",{name:"Munira for sellers"}).waitFor();
    assert.equal(await portrait.getByRole("link").getAttribute("href"),"#seller-plans");
    assert.ok(await portrait.getByText("Coming soon",{exact:true}).isVisible());
    const image=portrait.getByRole("img",{name:"Munira",exact:true});
    await image.scrollIntoViewIfNeeded();
    await image.evaluate(img=>img.decode());
    assert.ok(await image.evaluate(img=>img.naturalWidth>0));
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    if (process.env.BASTAH_SCREENSHOTS && [390,1440].includes(width)) {
      if (width === 1440) await plansSection.screenshot({path:`${process.env.BASTAH_SCREENSHOTS}/plans-en-desktop.jpg`});
      await portrait.screenshot({path:`${process.env.BASTAH_SCREENSHOTS}/munira-en-${width}.jpg`});
    }
    await plansSection.getByRole("link",{name:"See full details for Launch"}).click();
    await page.waitForURL(url=>url.pathname==="/en/pricing"&&url.hash==="#plan-growth");
    const details=page.locator("#plan-growth");
    await details.getByRole("heading",{name:"Launch",exact:true}).waitFor();
    assert.ok(await details.getByText("50 images per month (coming soon)",{exact:true}).isVisible());
    assert.equal(await details.getByRole("link",{name:"Choose Launch",exact:true}).getAttribute("href"), "/en/register?role=seller&plan=GROWTH");
    await page.close();
  }
  console.log("Plan hierarchy, prices, full details, Munira CTA, and desktop switch placement verified at five widths.");
} finally { await browser.close(); }
