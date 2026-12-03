import assert from "node:assert/strict";
import { createRequire } from "node:module";
const base = new URL(process.env.BASTAH_TEST_URL || "http://localhost:3000");
assert.ok(["localhost","127.0.0.1"].includes(base.hostname));
const { chromium } = createRequire(process.env.BROWSER_FIXTURE_DEPS+"/package.json")("playwright");
const browser = await chromium.launch({ executablePath: process.env.BASTAH_TEST_CHROMIUM || undefined, args: ["--no-sandbox"] });
const nonces = new Set();

async function checkDocument(response) {
  assert.ok(response?.ok(), "HTML document returned");
  const headers = await response.allHeaders();
  const scripts = (headers["content-security-policy"] || "").split("; ").find(d=>d.startsWith("script-src ")) || "";
  const nonce = scripts.match(/'nonce-([A-Za-z0-9+/]{24})'/)?.[1];
  assert.ok(nonce, "script policy contains a per-document nonce");
  assert.doesNotMatch(scripts,/unsafe-inline|unsafe-eval/);
  assert.match(headers["cache-control"],/no-store/);
  assert.equal(headers["content-security-policy-report-only"],undefined);
  assert.ok(!nonces.has(nonce),"nonce was not reused");
  nonces.add(nonce);
  return nonce;
}
try {
  for (const en of [false,true]) {
    const context = await browser.newContext({viewport:{width:en?1440:390,height:850}});
    await context.route("**/*",route=>new URL(route.request().url()).origin===base.origin?route.continue():route.abort());
    await context.route("**/api/auth/me",route=>route.fulfill({status:401,json:{}}));
    await context.addInitScript(() => {
      window.fixtureInlineScriptBlocks = 0;
      addEventListener("securitypolicyviolation",e=>{
        if(e.disposition==="enforce" && e.effectiveDirective==="script-src-elem" && e.blockedURI==="inline")
          window.fixtureInlineScriptBlocks++;
      });
    });
    const page = await context.newPage();
    for(const path of ["/register","/login","/checkout"]) {
      const response = await page.goto(new URL((en?"/en":"")+path,base).href,{waitUntil:"load"});
      const nonce = await checkDocument(response);
      assert.ok(await page.locator("script[nonce]").evaluateAll((nodes,n)=>nodes.some(el=>el.nonce===n),nonce),"Next uses the same nonce in HTML scripts");
      if(path==="/register"){
        await (en?page.getByRole("radio",{name:/^Seller/}):page.getByRole("button",{name:"مشتري",exact:true})).click();
        await (en?page.getByLabel("Saudi mobile number",{exact:true}):page.getByLabel("الجوال (اختياري)",{exact:true})).waitFor();
      }
      assert.equal(await page.evaluate(()=>window.fixtureInlineScriptBlocks),0);
    }
    await context.close();
  }
  const home = await fetch(new URL("/",base));
  assert.doesNotMatch(home.headers.get("content-security-policy")||"",/nonce-/);
  assert.ok(home.headers.has("content-security-policy-report-only"));
  console.log("Six bilingual pilot documents used unique matching nonces, preserved role selection, and left the homepage report-only.");
} finally {
  await browser.close();
}
