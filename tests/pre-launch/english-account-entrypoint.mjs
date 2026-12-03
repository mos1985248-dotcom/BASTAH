import assert from "node:assert/strict";
import { createRequire } from "node:module";

const base = new URL(process.env.BASTAH_TEST_URL || "http://localhost:3000");
assert.ok(["localhost", "127.0.0.1"].includes(base.hostname));
const { chromium } = createRequire(process.env.BROWSER_FIXTURE_DEPS + "/package.json")("playwright");
const browser = await chromium.launch({ executablePath: process.env.BASTAH_TEST_CHROMIUM || undefined });

const user = {
  id: "fixture-buyer", name: "Fixture Buyer", email: "buyer@example.test",
  avatar: null, role: "BUYER", isVerified: true, store: null,
};
const loginHref = "/en/login?redirect=%2Fen%2Faccount";
const pathIs = path => url => url.pathname === path;

try {
  for (const width of [390, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 950 } });
    let session = "guest";
    const docPaths = [];
    page.on("framenavigated", frame => {
      if (frame === page.mainFrame() && frame.url().startsWith(base.origin)) {
        docPaths.push(new URL(frame.url()).pathname);
      }
    });
    await page.route("**/*", async route => {
      const url = new URL(route.request().url());
      if (url.pathname.endsWith("/auth/v1/token") && ["localhost","127.0.0.1"].includes(url.hostname) && url.searchParams.get("grant_type") === "password") {
        assert.equal(route.request().postDataJSON().email, user.email);
        session = "signed-in";
        const claims = Buffer.from(JSON.stringify({ sub:user.id, exp:Math.floor(Date.now()/1000)+3600 })).toString("base64url");
        return route.fulfill({ json: {
          access_token:"eyJhbGciOiJIUzI1NiJ9."+claims+".fixture",
          refresh_token:"fixture", expires_in:3600, token_type:"bearer",
          user:{id:user.id,email:user.email,aud:"authenticated",app_metadata:{},user_metadata:{}},
        } });
      }
      if (url.origin !== base.origin) return route.abort();
      if (url.pathname === "/api/auth/me") {
        if (session === "unavailable") return route.fulfill({ status:503,json:{error:"Fixture"}} );
        return session === "signed-in"
          ? route.fulfill({ json:{user} })
          : route.fulfill({ status:401,json:{error:"Signed out"} });
      }
      if (url.pathname === "/api/orders") return route.fulfill({ json:{orders:[],pagination:{pages:0}} });
      return route.continue();
    });
    const accountLink = () => width === 390
      ? page.getByRole("navigation",{name:"Mobile navigation"}).getByRole("link",{name:"Account",exact:true})
      : page.locator("[data-english-header]").getByRole("link",{name:"My Account",exact:true});
    const goto = path => page.goto(new URL(path,base).href,{waitUntil:"domcontentloaded"});
    await goto("/en");
    await page.locator(`a[href="${loginHref}"]`).first().waitFor({state:"attached"});
    assert.equal(await accountLink().getAttribute("href"),loginHref);
    await accountLink().click();
    await page.waitForURL(pathIs("/en/login"));
    await page.getByRole("heading",{name:"Welcome back"}).waitFor();
    assert.equal(new URL(page.url()).searchParams.get("redirect"),"/en/account");
    assert.ok(!docPaths.includes("/en/account"),"guest does not visit the intermediate page");
    await page.getByRole("textbox",{name:"Email address"}).fill(user.email);
    await page.getByLabel("Password",{exact:true}).filter({visible:true}).fill("fixture-only");
    await page.getByRole("button",{name:"Sign in",exact:true}).click();
    await page.waitForURL(pathIs("/en/account"));
    await page.getByRole("heading",{name:/Welcome, Fixture Buyer/}).waitFor();
    await Promise.all([page.waitForResponse(r=>r.url()===base.origin+"/api/auth/me"&&r.ok()),goto("/en")]);
    assert.equal(await accountLink().getAttribute("href"),"/en/account");
    await accountLink().click();
    await page.getByRole("heading",{name:"My orders"}).waitFor();
    session = "guest";
    await goto("/en/account?view=history#orders");
    await page.waitForURL(pathIs("/en/login"));
    assert.equal(new URL(page.url()).searchParams.get("redirect"),"/en/account?view=history#orders");
    session = "unavailable";
    await goto("/en/account");
    await page.getByRole("alert").filter({hasText:"Unable to check your session"}).waitFor();
    assert.equal(new URL(page.url()).pathname,"/en/account");
    session = "guest";
    await page.getByRole("button",{name:"Try again",exact:true}).click();
    await page.waitForURL(pathIs("/en/login"));
    await page.close();
  }
  console.log("English account passed at 390/1440px: guest direct sign-in, mocked email login and return, known user, direct link, and session retry.");
} finally { await browser.close(); }
