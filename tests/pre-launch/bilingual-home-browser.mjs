import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(process.env.BROWSER_FIXTURE_DEPS + "/package.json");
const { chromium } = require("playwright");
const base = "http://localhost:3000";

const browser = await chromium.launch({ headless: true, executablePath: process.env.BASTAH_TEST_CHROMIUM || undefined });
try {
  for (const [width, height] of [[390, 844], [820, 1024], [1440, 950], [1920, 1080]]) {
    for (const locale of ["ar", "en"]) {
      const page = await browser.newPage({ viewport: { width, height } });
      await page.route("**/*", route => new URL(route.request().url()).origin === base ? route.continue() : route.abort());
      await page.goto(base + (locale === "en" ? "/en" : "/"), { waitUntil: "load" });
      const video = page.locator("video[playsinline]").first();
      await video.waitFor({ state: "attached" });
      try {
        await page.waitForFunction(() => {
          const video = document.querySelector("video");
          return video?.readyState >= 2 && !video.paused && video.currentTime > .15;
        }, undefined, { timeout: 16000 });
      } catch {
        const state = await video.evaluate(v => ({ src: v.getAttribute("src"), current: v.currentSrc, paused: v.paused, ready: v.readyState, time: v.currentTime, error: v.error?.message, mp4: v.canPlayType('video/mp4; codecs="avc1.64001f"'), reduced: matchMedia("(prefers-reduced-motion: reduce)").matches, saveData: navigator.connection?.saveData }));
        assert.fail(`${locale} autoplay at ${width}px: ${JSON.stringify(state)}`);
      }
      const filename = await video.getAttribute("src");
      const supported = locale === "en" ? ["/videos/bastah-heritage-en.mp4", "/videos/bastah-heritage-en.webm"] : ["/videos/bastah-heritage-readex-logo.mp4", "/videos/bastah-heritage-ar.webm"];
      assert.ok(supported.includes(filename), filename);
      await page.evaluate(() => document.fonts.ready.then(() => undefined));
      const type = await page.evaluate(() => {
        const title = document.querySelector('h1');
        const shell = document.querySelector('[data-english-site]');
        const heading = getComputedStyle(title);
        const body = getComputedStyle(shell || document.body);
        const standardHeading = document.getElementById("en-souk-heading");
        return {
          heading: heading.fontFamily, axes: heading.fontVariationSettings,
          body: body.fontFamily, leading: parseFloat(body.lineHeight) / parseFloat(body.fontSize),
          tone: standardHeading && getComputedStyle(standardHeading).color,
          frauncesLoaded: [...document.fonts].some(font => /fraunces/i.test(font.family) && font.status === 'loaded'),
          sansLoaded: [...document.fonts].some(font => /dm[_ ]sans/i.test(font.family) && font.status === 'loaded'),
        };
      });
      if (locale === "en") {
        assert.match(type.heading, /fraunces/i);
        assert.match(type.axes, /"SOFT" 55/);
        assert.match(type.axes, /"WONK" 1/);
        assert.match(type.body, /dm[_ ]sans/i);
        assert.ok(type.leading >= 1.6);
        assert.equal(type.tone, "rgb(53, 39, 30)");
        assert.ok(type.frauncesLoaded && type.sansLoaded, "The English faces actually load");
        assert.equal(await page.getByRole("link", { name: "Shop by category", exact: true }).count(), 1);
      } else {
        assert.doesNotMatch(type.heading, /fraunces/i);
        assert.doesNotMatch(type.body, /dm[_ ]sans/i);
        assert.equal(type.frauncesLoaded || type.sansLoaded, false);
      }
      const widthCheck = await page.evaluate(() => {
        const souk = document.getElementById("souk");
        const hero = document.getElementById("souk-intro")?.closest("section")?.firstElementChild;
        const media = hero?.querySelector("video");
        return {
          inner: innerWidth, scroll: document.documentElement.scrollWidth, souk: souk?.getBoundingClientRect().width,
          hero: hero?.getBoundingClientRect().width, film: media?.getBoundingClientRect().width, filmHeight:media?.getBoundingClientRect().height,
          otherSections: ["categories","visiting","seller-plans"].map(id=>document.getElementById(id)?.getBoundingClientRect().width),
          ledger: document.getElementById("english-merchant-tools")?.closest("section")?.getBoundingClientRect().width,
          decorativeHeadings: [...document.querySelectorAll('main [class*="ornament"]')].filter(el=>getComputedStyle(el).display!=="none").length,
          fit: media ? getComputedStyle(media).objectFit : null,
        };
      });
      assert.ok(widthCheck.scroll <= widthCheck.inner + 1, `${locale} layout overflow @ ${width}`);
      if (locale === "en") {
        assert.ok(widthCheck.souk > 0 && widthCheck.souk <= 1461, "English content uses an adaptive width cap");
        if (width>=1440) assert.ok(widthCheck.souk/width >=.73 && widthCheck.souk/width <=.92,"desktop content has breathing room without a narrow centre strip");
        for (const w of [...widthCheck.otherSections,widthCheck.ledger]) assert.ok(Math.abs(w - widthCheck.hero) <= 1, "shopping, visitor and merchant sections share the hero width");
        assert.equal(widthCheck.decorativeHeadings,0,"no decorative ornament before English headings");
        assert.ok(Math.abs(widthCheck.hero - widthCheck.souk) <= 1, "the English hero aligns with the rest of the page");
        assert.equal(widthCheck.fit, "contain", "the full film frame is visible");
        assert.ok(widthCheck.film > 200 && widthCheck.film <= 731, "the film stays within the bounded hero");
        if (width>=1440) {
          assert.ok(Math.abs(widthCheck.film/widthCheck.hero-.5)<.025,"film takes about half the desktop hero");
          assert.ok(Math.abs(widthCheck.film/widthCheck.filmHeight-16/9)<.045,"desktop film has a landscape frame");
        }
        assert.equal(await video.evaluate(v=>v.muted),true);
        const nav=page.getByRole("navigation",{name:"Main navigation",exact:true});
        for (const label of ["Home","Stall Walkway","Categories","Products","Offers","Journal","Our Story","Help"]) {
          assert.equal(await nav.getByRole("link",{name:label,exact:true}).isVisible(),true);
        }
        const search=page.getByRole("search",{name:"Site search"});
        assert.equal(await search.getByRole("searchbox",{name:"Search products and stalls"}).isVisible(),true);
        const localeButton=page.getByRole("link",{name:"العربية",exact:true});
        assert.equal(await localeButton.count(),1);
        assert.ok(await localeButton.evaluate(el=>el.getBoundingClientRect().height>=44));
        const footer=page.locator("footer");
        const logo=footer.locator("[data-footer-logo] img");
        await logo.scrollIntoViewIfNeeded();
        await logo.evaluate(el=>el.decode());
        assert.ok(await logo.evaluate(el=>el.naturalWidth>0 && getComputedStyle(el.parentElement).backgroundColor==="rgb(255, 246, 229)"));
        assert.equal(await footer.locator("nav li a").count(),17);
        assert.ok(await footer.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
        if (process.env.BASTAH_SCREENSHOTS && [390,1440].includes(width)) await footer.screenshot({path:`${process.env.BASTAH_SCREENSHOTS}/footer-en-${width}.jpg`});
        await page.evaluate(()=>window.scrollTo(0,0));
        await page.waitForFunction(()=>!document.querySelector("video")?.paused);
        await page.getByRole("heading", { name: "Meet the stalls in our souk" }).waitFor();
        assert.ok(await page.evaluate(() => document.getElementById("souk").offsetTop < document.getElementById("categories").offsetTop));
      }
      const pause = page.getByRole("button", { name: locale === "en" ? "Pause the souk film" : "أوقف فيديو السوق مؤقتًا" });
      await pause.click();
      assert.equal(await video.evaluate(v => v.paused), true);
      if (process.env.BASTAH_SCREENSHOTS && [390, 1440].includes(width)) {
        await page.screenshot({ path: `${process.env.BASTAH_SCREENSHOTS}/${locale}-${width}.jpg`, type: "jpeg", quality: 83 });
      }
      await page.close();
    }
  }
  const quiet = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
  await quiet.goto(base + "/en", { waitUntil: "load" });
  const poster = quiet.getByAltText("Lanterns in a traditional Saudi souk");
  await poster.waitFor();
  assert.ok(await poster.evaluate(image => image.complete && image.naturalWidth > 0));
  assert.equal(await quiet.locator("video").first().getAttribute("src"), null);
  await quiet.getByRole("button", { name: "Play the souk film" }).click();
  await quiet.waitForFunction(() => document.querySelector("video")?.currentTime > .15);
  await quiet.getByRole("searchbox",{name:"Search products and stalls"}).fill("Qassim dates");
  await quiet.getByRole("searchbox",{name:"Search products and stalls"}).press("Enter");
  await quiet.waitForURL(url=>url.pathname==="/en/marketplace"&&url.searchParams.get("search")==="Qassim dates");
  await quiet.getByRole("heading",{name:"Shop from Saudi homes",exact:true}).waitFor();
  await quiet.getByRole("tab",{name:"Stall walkway",exact:true}).click();
  await quiet.getByRole("heading",{name:"Stall walkway",exact:true}).waitFor();
  await quiet.goto(base+"/en/marketplace?view=stores&search=Qassim#stores");
  await quiet.getByRole("link",{name:"العربية",exact:true}).click();
  await quiet.waitForURL(url=>url.pathname==="/marketplace"&&url.searchParams.get("view")==="stores"&&url.searchParams.get("search")==="Qassim"&&url.hash==="#stores");
  console.log("Bilingual home: playback and pause at 390/820/1440; bounded English layout; poster and opt-in playback for reduced motion.");
} finally {
  await browser.close();
}
