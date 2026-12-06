import assert from "node:assert/strict";
import { createRequire } from "node:module";

const base = new URL(process.env.BASTAH_TEST_URL || "http://localhost:3000");
assert.ok(["localhost","127.0.0.1"].includes(base.hostname));
const { chromium } = createRequire(process.env.BROWSER_FIXTURE_DEPS + "/package.json")("playwright");
const browser = await chromium.launch({executablePath:process.env.BASTAH_TEST_CHROMIUM || undefined});

try {
  for (const width of [320,390,600,1440]) {
    const page = await browser.newPage({viewport:{width,height:740},reducedMotion:"reduce"});
    await page.addInitScript(()=>sessionStorage.setItem("bastah.munira.welcome.v1","1"));
    await page.route("**/*", route=>{
      const url=new URL(route.request().url());
      if(url.origin!==base.origin)return route.abort();
      if(url.pathname==="/api/auth/me")return route.fulfill({status:401,json:{}});
      return route.continue();
    });
    const goto = path=>page.goto(new URL(path,base).href,{waitUntil:"domcontentloaded"});
    await goto("/en");
    const header=page.locator("[data-english-header]");
    const menu=header.getByRole("navigation",{name:"Main navigation"});
    const searchForm=header.getByRole("search",{name:"Site search"});
    const hero=page.locator("section[aria-labelledby='souk-intro']");
    const film=await hero.locator("video").boundingBox();
    const headline=await hero.getByRole("heading",{level:1}).boundingBox();
    const pageFits=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1);
    assert.ok(await pageFits());
    if(width<768){
      const box=await header.boundingBox();
      const logo=await header.getByRole("link",{name:"Bastah Mart home"}).boundingBox();
      assert.ok(box.height<=74,"collapsed mobile header is one row");
      assert.ok(Math.abs(logo.x+logo.width/2-width/2)<2);
      assert.ok(!await menu.isVisible() && !await searchForm.isVisible());
      assert.ok(film.y+film.height<=headline.y && film.width>=width-28,"the mobile film is first and flush with the card");
      const browse=await hero.getByRole("link",{name:"All stalls",exact:true}).boundingBox();
      const sell=await hero.getByRole("link",{name:"Free stall signup",exact:true}).boundingBox();
      assert.ok(Math.abs(browse.y-sell.y)<2 && sell.y+sell.height<630,"both actions fit on the first view");
      const bottom=page.getByRole("navigation",{name:"Mobile navigation"});
      assert.equal(await bottom.getByRole("link").count(),5);
      assert.equal(await bottom.getByRole("link",{name:"Open a stall"}).getAttribute("href"),"/en/register?role=seller");
      const bottomLinks=await bottom.getByRole("link").all();
      assert.equal(await bottomLinks[2].innerText(),"Open a stall");
      if(width===390 && process.env.BASTAH_SCREENSHOTS) await page.screenshot({path:process.env.BASTAH_SCREENSHOTS+"/bastah-en-mobile.jpg"});
      await header.getByRole("button",{name:"Open menu"}).click();
      await menu.getByRole("link",{name:"Favourites",exact:true}).waitFor();
      assert.equal(await menu.getByRole("link",{name:"العربية"}).getAttribute("href"),"/");
      assert.ok(!await searchForm.isVisible());
      await page.keyboard.press("Escape");
      assert.ok(!await menu.isVisible());
      assert.ok(await header.getByRole("button",{name:"Open menu"}).evaluate(el=>document.activeElement===el));
      await header.getByRole("button",{name:"Open search"}).click();
      const input=searchForm.getByRole("searchbox",{name:"Search products and stalls"});
      await input.fill("dates");
      await searchForm.getByRole("button",{name:"Search",exact:true}).click();
      await page.waitForURL(url=>url.pathname==="/en/marketplace"&&url.searchParams.get("search")==="dates");
      assert.ok(!await searchForm.isVisible(),"panel closes on search navigation");
      await page.close();
    } else {
      assert.ok(await menu.isVisible() && await searchForm.isVisible());
      assert.ok(await header.getByRole("link",{name:"العربية"}).isVisible());
      assert.ok(await hero.getByRole("link",{name:"Shopping while visiting?"}).isVisible());
      assert.ok(headline.x<film.x,"desktop hero keeps its side-by-side layout");
      await page.close();
    }
  }
  console.log("English mobile shell passed at 320/390/600px: compact header, search, menu, video frame, CTAs and bottom navigation; desktop unchanged at 1440px.");
} finally { await browser.close(); }
