import assert from "node:assert/strict";
import { createRequire } from "node:module";

const base = new URL(process.env.BASTAH_TEST_URL || "http://localhost:3000");
assert.ok(["localhost", "127.0.0.1"].includes(base.hostname));
const { chromium } = createRequire(process.env.BROWSER_FIXTURE_DEPS + "/package.json")("playwright");
const browser = await chromium.launch({ executablePath: process.env.BASTAH_TEST_CHROMIUM || undefined });

async function open(locale, viewport, reducedMotion = "no-preference", start) {
  const page = await browser.newPage({ viewport, reducedMotion });
  await page.addInitScript(() => {
    window.__muniraSound = { played: 0, ended: 0 };
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function (...args) {
      if (this.currentSrc.endsWith("/audio/munira-welcome.mp3") || this.src.endsWith("/audio/munira-welcome.mp3")) {
        window.__muniraSound.played++;
        this.addEventListener("ended", () => window.__muniraSound.ended++, { once:true });
      }
      return play.apply(this, args);
    };
  });
  await page.route("**/*", route => {
    if (new URL(route.request().url()).origin !== base.origin) return route.abort();
    if (new URL(route.request().url()).pathname === "/api/auth/me") return route.fulfill({ status:401,json:{} });
    return route.continue();
  });
  const home = locale === "en" ? "/en" : "/";
  const goto = path => page.goto(new URL(path,base).href,{waitUntil:"domcontentloaded"});
  await goto(start ?? home);
  return { page, goto, home, welcome:page.locator("[data-munira-welcome]"), button:page.locator("#public-munira-launch") };
}

try {
  for (const locale of ["ar", "en"]) {
    const {page,goto,home,welcome,button} = await open(locale,{width:1440,height:900});
    await welcome.waitFor();
    const title = locale === "ar" ? "حياك في بسطة مارت!" : "Welcome to the souk!";
    assert.ok(await welcome.getByText(title,{exact:true}).isVisible());
    const header = await page.locator("header").first().boundingBox();
    const first = await button.boundingBox();
    assert.ok(first.y >= header.y + header.height && first.y < 250,"the launcher starts beneath the header");
    assert.equal(await page.evaluate(() => window.__muniraSound.played),0);
    await page.evaluate(() => window.scrollTo({ top:document.scrollingElement.scrollHeight, behavior:"instant" }));
    await page.waitForFunction(() => document.querySelector("#public-munira-launch").getBoundingClientRect().bottom > innerHeight-25);
    const last = await button.boundingBox();
    assert.ok(last.y > first.y + 350 && last.y + last.height < 900);
    assert.equal(await page.evaluate(() => window.__muniraSound.played),0,"scrolling does not trigger audio");
    await page.mouse.click(4,450);
    await page.waitForFunction(() => window.__muniraSound.ended === 1,{},{timeout:6000});
    await page.mouse.click(4,450);
    assert.equal(await page.evaluate(() => window.__muniraSound.played),1,"chime plays only once");
    await button.click();
    await page.getByRole("dialog").waitFor();
    await welcome.waitFor({state:"detached"});
    await goto(home);
    await page.waitForTimeout(1050);
    assert.equal(await welcome.count(),0,"welcome does not repeat on reload");
    await page.close();
  }
  {
    const {page,welcome,button,goto} = await open("en",{width:390,height:850});
    await welcome.waitFor();
    const nav = await page.getByRole("navigation",{name:"Mobile navigation"}).boundingBox();
    const buttonBox = await button.boundingBox();
    const welcomeBox = await welcome.boundingBox();
    assert.ok(buttonBox.y + buttonBox.height <= nav.y && welcomeBox.y + welcomeBox.height < nav.y);
    assert.equal(await button.getAttribute("data-positioned"),"true","mobile drag positioning remains on");
    const sound = welcome.getByRole("button",{name:"Munira welcome sound",exact:true});
    await sound.click();
    assert.equal(await sound.getAttribute("aria-pressed"),"false");
    await page.mouse.click(4,450);
    assert.equal(await page.evaluate(() => window.__muniraSound.played),0);
    await welcome.getByRole("button",{name:"Dismiss Munira’s welcome"}).click();
    await welcome.waitFor({state:"detached"});
    assert.ok(await button.evaluate(el=>el===document.activeElement));
    await goto("/en/marketplace");
    await page.waitForTimeout(1050);
    assert.equal(await welcome.count(),0,"welcome is shared across public pages in the session");
    await page.close();
  }
  {
    const {page,welcome,button} = await open("en",{width:1440,height:900},"reduce");
    await welcome.waitFor();
    const first = await button.boundingBox();
    await page.evaluate(() => window.scrollTo({top:document.scrollingElement.scrollHeight,behavior:"instant"}));
    await page.waitForFunction(() => window.scrollY > 100);
    assert.equal((await button.boundingBox()).y,first.y,"reduced-motion preference keeps the launcher still");
    await page.close();
  }
  {
    const {page,welcome} = await open("en",{width:1440,height:900},"no-preference","/en/login");
    await page.getByRole("heading",{name:"Welcome back"}).waitFor();
    await page.waitForTimeout(1050);
    assert.equal(await welcome.count(),0,"no unsolicited welcome on the sign-in form");
    await page.close();
  }
  console.log("Munira AR/EN welcome, real MP3 playback after interaction, mute, dismissal, chat, desktop travel and mobile position verified.");
} finally {
  await browser.close();
}
