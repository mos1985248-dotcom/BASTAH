import assert from "node:assert/strict";
import { createRequire } from "node:module";

const base = new URL(process.env.BASTAH_TEST_URL || "http://localhost:3000");
assert.ok(["localhost","127.0.0.1"].includes(base.hostname));
const { chromium } = createRequire(process.env.BROWSER_FIXTURE_DEPS + "/package.json")("playwright");
const browser = await chromium.launch({executablePath:process.env.BASTAH_TEST_CHROMIUM || undefined});
const categories = ["dates","honey","oud-perfumes","abayas-accessories","home-decor","natural-products","kitchen"]
  .map((slug,i)=>({id:"fixture-"+i,slug,nameAr:"فئة "+i,nameEn:"Category "+i,image:null}));

try {
  for (const width of [390,1440]) {
    const page = await browser.newPage({viewport:{width,height:900},reducedMotion:"reduce"});
    let actor;
    let phonePayload;
    let signUpPayload;
    let syncPayload;
    let accepted = false;
    const role = width === 390 ? "BUYER" : "SELLER";
    await page.route("**/*", async route => {
      const url = new URL(route.request().url());
      if (url.origin !== base.origin) return route.abort();
      if (url.pathname === "/api/categories") return route.fulfill({json:{categories}});
      if (url.pathname === "/api/stores") return route.fulfill({json:{stores:[]}});
      if (url.pathname.endsWith("/auth/v1/otp")) {
        phonePayload=route.request().postDataJSON();
        return route.fulfill({json:{}});
      }
      if (url.pathname.endsWith("/auth/v1/signup")) {
        signUpPayload=route.request().postDataJSON();
        actor={id:"fixture-"+role,email:"fixture@example.test",name:"Fixture "+role,role:signUpPayload.data.role,avatar:null,isVerified:true,store:null};
        const claims=Buffer.from(JSON.stringify({sub:actor.id,exp:Math.floor(Date.now()/1000)+3600})).toString("base64url");
        return route.fulfill({json:{
          access_token:"eyJhbGciOiJIUzI1NiJ9."+claims+".fixture",
          refresh_token:"fixture",expires_in:3600,token_type:"bearer",
          user:{id:actor.id,email:actor.email,aud:"authenticated",app_metadata:{},user_metadata:{}},
        }});
      }
      if (url.pathname === "/api/auth/sync") {
        syncPayload=route.request().postDataJSON();
        return route.fulfill({status:201,json:{user:actor}});
      }
      if (url.pathname === "/api/auth/me") return actor
        ? route.fulfill({json:{user:actor}})
        : route.fulfill({status:401,json:{}});
      if (url.pathname === "/api/auth/terms") {
        if (route.request().method()==="POST") accepted=true;
        return route.fulfill({json:{version:"fixture",acceptedAt:accepted?"2026-01-01T00:00:00.000Z":null}});
      }
      return route.continue();
    });
    const goto = path => page.goto(new URL(path,base).href,{waitUntil:"domcontentloaded"});
    await goto("/");
    const ar = page.getByText("بسطة مارت © 2026 — جميع الحقوق محفوظة",{exact:true}).last();
    assert.ok(await ar.evaluate(el=>+getComputedStyle(el).fontWeight===400 && parseFloat(getComputedStyle(el).fontSize)<=14));
    await goto("/en");
    const en = page.getByText("© 2026 Bastah Mart. All rights reserved.",{exact:true});
    assert.ok(await en.evaluate(el=>{
      const box=el.getBoundingClientRect();
      return getComputedStyle(el).textAlign==="center" && Math.abs(box.left+box.width/2-innerWidth/2)<3;
    }));
    const categoryGrid=page.locator("#categories");
    const more=categoryGrid.getByRole("link",{name:/^More/});
    await more.waitFor();
    assert.equal(await categoryGrid.getByRole("link").count(),8);
    assert.match(await categoryGrid.getByRole("link").last().innerText(),/^More/);
    await page.locator("[data-munira-welcome] button").last().click({timeout:3000}).catch(()=>{});
    await more.click();
    await page.waitForURL(url=>url.pathname==="/en/marketplace"&&url.search==="");
    if (role === "SELLER") {
      await goto("/en");
      await page.locator("#english-main").getByRole("link",{name:/^Open a stall/}).click();
      await page.waitForURL(url=>url.pathname==="/en/register"&&url.searchParams.get("role")==="seller");
    } else {
      await goto("/en/login");
      await page.getByRole("link",{name:/Create an account/}).click();
      await page.waitForURL(url=>url.pathname==="/en/register");
    }
    const buyer=page.getByRole("radio",{name:/^Buyer/});
    const seller=page.getByRole("radio",{name:/^Seller/});
    await buyer.waitFor();
    assert.equal(await buyer.isChecked(),role==="BUYER");
    assert.equal(await seller.isChecked(),role==="SELLER");
    if (role==="SELLER") {
      await buyer.check();
      assert.ok(await page.getByLabel("Saudi mobile (optional)",{exact:true}).isVisible());
      await seller.check();
      assert.ok(await page.getByLabel("Saudi mobile number",{exact:true}).evaluate(el=>el.required));
      await page.getByRole("button",{name:"Mobile number",exact:true}).click();
      await page.getByLabel("Full name",{exact:true}).fill("Fixture Seller");
      await page.getByPlaceholder("05XXXXXXXX").fill("0512345678");
      await page.getByRole("button",{name:/Send.*code/i}).click();
      await page.waitForFunction(()=>document.querySelector('input[autocomplete="one-time-code"]'));
      assert.equal(phonePayload.data.role,"SELLER");
      await page.getByRole("button",{name:"Email",exact:true}).click();
      await page.getByLabel("Saudi mobile number",{exact:true}).fill("0512345678");
    }
    await page.getByLabel("Full name",{exact:true}).fill("Fixture "+role);
    await page.getByLabel("Email address",{exact:true}).fill("fixture@example.test");
    await page.getByLabel("Password (at least 8 characters)",{exact:true}).fill("fixture-secret");
    await page.getByRole("button",{name:"Create account",exact:true}).click();
    await page.waitForURL(url=>url.pathname==="/en/account/terms");
    await page.getByRole("checkbox",{name:/I have read/}).check();
    await page.getByRole("button",{name:"Confirm acceptance",exact:true}).click();
    const continuation=page.getByRole("link",{name:/^Continue/});
    await continuation.waitFor();
    assert.equal(await continuation.getAttribute("href"),role==="SELLER"?"/en/seller":"/en/account");
    assert.equal(signUpPayload.data.role,role);
    assert.equal(syncPayload.role,role);
    if (role==="SELLER") assert.equal(signUpPayload.data.phone,"+966512345678");
    await page.close();
  }
  console.log("English seller and buyer registration, terms destinations, More tile, and both copyright lines passed at phone and desktop sizes.");
} finally { await browser.close(); }
