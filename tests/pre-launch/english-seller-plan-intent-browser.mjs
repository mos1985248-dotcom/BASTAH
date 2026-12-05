// Loopback browser regression. Supabase, account, stall and billing calls are fixtures.
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const base = new URL(process.env.BASTAH_TEST_URL || "http://127.0.0.1:3000");
assert.ok(["localhost", "127.0.0.1"].includes(base.hostname));
const { chromium } = createRequire(process.env.BROWSER_FIXTURE_DEPS + "/package.json")("playwright");
const plans = [
  { plan: "FREE", nameAr: "بداية", priceMonthly: 0, priceYearly: 0, maxProducts: 3 },
  { plan: "STARTER", nameAr: "نمو", priceMonthly: 49, priceYearly: 499, maxProducts: 20 },
  { plan: "GROWTH", nameAr: "انطلاق", priceMonthly: 99, priceYearly: 999, maxProducts: 50 },
  { plan: "PRO", nameAr: "ازدهار", priceMonthly: 199, priceYearly: 1999, maxProducts: null },
];
const subscription = { plan: "FREE", status: "ACTIVE", billingCycle: "monthly", startDate: null, endDate: null, gracePeriodEndsAt: null, pricePerMonth: 0 };

for (const width of [390, 1440]) {
  const browser = await chromium.launch({ executablePath: process.env.BASTAH_TEST_CHROMIUM || undefined,
    args: process.env.BASTAH_TEST_CHROMIUM ? ["--single-process", "--disable-dev-shm-usage"] : [],
  });
  try {
    const page = await browser.newPage({viewport:{width,height:900}});
    page.setDefaultTimeout(20000);
    let signedIn = false, termsAccepted = false, store = null, signup = null, checkoutPosts = 0;
    await page.route("**/*", async route => {
      const req = route.request();
      const url = new URL(req.url());
      if (url.hostname === "test-example.supabase.co" && url.pathname === "/auth/v1/signup") {
        const headers = { "access-control-allow-origin": "*", "access-control-allow-methods": "POST, OPTIONS", "access-control-allow-headers": "*" };
        if (req.method() === "OPTIONS") return route.fulfill({status:204,headers});
        signup = {body:req.postDataJSON(), callback:new URL(url.searchParams.get("redirect_to"))};
        return route.fulfill({json:{id:"fixture-seller",email:"seller@example.test",identities:[{id:"fixture-identity"}]},headers});
      }
      if (url.origin !== base.origin) return route.abort();
      if (!url.pathname.startsWith("/api/")) return route.continue();
      const json = (payload, status=200) => route.fulfill({json:payload,status});
      switch (url.pathname) {
        case "/api/auth/me": return signedIn ? json({user:{id:"fixture-seller",name:"Fixture seller",role:"SELLER",store}}) : json({error:"anonymous"},401);
        case "/api/auth/terms":
          if (req.method() === "POST") {
            assert.deepEqual(req.postDataJSON(), {version:"fixture-terms",accepted:true});
            termsAccepted = true;
          }
          return json({version:"fixture-terms",acceptedAt:termsAccepted?"2026-12-05T00:00:00Z":null});
        case "/api/stores":
          if (req.method() !== "POST") return json({stores:[]});
          assert.deepEqual(req.postDataJSON(), {nameAr:"Fixture stall",city:"Riyadh",whatsapp:"+966512345678"});
          store = {id:"fixture-stall",slug:"fixture-stall",status:"ACTIVE"};
          return json({store},201);
        case "/api/subscription/plans": return json({plans});
        case "/api/subscription": return json({subscription,promotion:null,planConfig:plans[0],invoices:[]});
        case "/api/subscription/checkout": checkoutPosts++; return json({error:"Checkout must not be submitted in this test."},400);
        default: return json({});
      }
    });
    const go = path => page.goto(new URL(path,base).href,{waitUntil:"domcontentloaded"});
    await go("/en/pricing");
    const choose = page.getByRole("link",{name:"Choose Launch",exact:true});
    await choose.click();
    await page.waitForURL(url=>url.pathname==="/en/register"&&url.searchParams.get("plan")==="GROWTH");
    assert.ok(await page.locator('input[name="registration-role"][value="SELLER"]').isChecked());
    await page.getByText("Selected plan: Launch.",{exact:true}).waitFor();
    await page.getByText("Create your account, set up your stall, then add your first product.",{exact:true}).waitFor();
    assert.equal(await page.getByText("The seller dashboard is currently in Arabic",{exact:false}).count(),0);

    await page.getByLabel("Full name",{exact:true}).fill("Fixture seller");
    await page.getByLabel("Saudi mobile number",{exact:true}).fill("0512345678");
    await page.getByLabel("Email address",{exact:true}).fill("seller@example.test");
    await page.getByLabel("Password (at least 8 characters)",{exact:true}).fill("synthetic-password");
    await page.getByRole("button",{name:"Create account",exact:true}).click();
    await page.getByText(/Check your email for the confirmation link/).waitFor();
    assert.equal(signup.body.data.role,"SELLER");
    assert.equal(signup.callback.pathname,"/auth/callback");
    const termsPath = signup.callback.searchParams.get("next");
    assert.equal(new URL(termsPath,base).searchParams.get("redirect"),"/en/seller/billing?plan=GROWTH");
    const signIn = page.locator("article").getByRole("link",{name:"Sign in",exact:true});
    assert.equal(new URL(await signIn.getAttribute("href"),base).searchParams.get("redirect"),termsPath);

    // Signed-in states below simulate returning from email confirmation or login.
    signedIn = true;
    await go(termsPath);
    await page.getByRole("checkbox").check();
    await page.getByRole("button",{name:"Confirm acceptance",exact:true}).click();
    await page.getByRole("link",{name:"Continue",exact:true}).click();
    await page.waitForURL(url=>url.pathname==="/en/seller/create-stall"&&url.searchParams.get("plan")==="GROWTH");
    await page.getByRole("heading",{name:"Open your stall",exact:true}).waitFor();
    await page.getByLabel("Stall name",{exact:true}).fill("Fixture stall");
    await page.getByLabel("City",{exact:true}).fill("Riyadh");
    await page.getByLabel("Stall WhatsApp number",{exact:true}).fill("0512345678");
    await page.getByRole("button",{name:"Open my stall",exact:true}).click();
    await page.waitForURL(url=>url.pathname==="/en/seller/billing"&&url.searchParams.get("plan")==="GROWTH");
    const select = page.getByLabel("Seller plan",{exact:true});
    await select.waitFor();
    assert.equal(await select.inputValue(),"GROWTH");
    assert.ok(await page.getByRole("link",{name:"add a product",exact:true}).isVisible());
    await page.getByRole("button",{name:"Review change",exact:true}).click();
    await page.getByRole("button",{name:"Continue to Moyasar",exact:true}).waitFor();
    assert.equal(checkoutPosts,0);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));

    await go("/en/pricing");
    const beginning = page.getByRole("link",{name:"Choose Beginning",exact:true});
    await page.waitForFunction(() => document.querySelector('a[aria-label="Choose Beginning"]')?.getAttribute("href") === "/en/seller/billing?plan=FREE");
    await beginning.click();
    await page.getByRole("button",{name:"Current plan",exact:true}).waitFor();
    assert.equal(checkoutPosts,0);
    console.log(`English seller plan intent, terms, setup and billing review passed at ${width}px.`);
  } finally {
    await browser.close();
  }
}
