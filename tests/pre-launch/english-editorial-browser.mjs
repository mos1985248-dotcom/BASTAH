import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { PrismaClient } from "@prisma/client";

const base = new URL(process.env.BASTAH_TEST_URL || "http://localhost:3000");
assert.ok(["localhost", "127.0.0.1"].includes(base.hostname));
const db = new URL(process.env.DATABASE_URL);
assert.equal(db.hostname,"127.0.0.1");
assert.equal(db.pathname,"/editorial_test"); // Fixture DB only; never seed real articles.
const dbClient = new PrismaClient();
const require = createRequire(process.env.BROWSER_FIXTURE_DEPS + "/package.json");
const { chromium } = require("playwright");

const slug = "fixture-souq-worktable";
const draft = "fixture-editorial-draft";
const original = "fixture-arabic-only";
const makers = "fixture-seller-notes";
const markets = "fixture-souk-notes";
const date = new Date("2026-01-15T10:15:00Z");
let browser;
try {
  await dbClient.blogPost.createMany({data:[
    {slug,titleAr:"طاولة الصانع",titleEn:"At the maker’s worktable",excerptEn:"A look at craft in the souk.",contentAr:"النص العربي.",contentEn:"A story about the people who make it.\n\nThe second paragraph stays easy to read on a phone.",coverImage:"/images/story/story-store-life.jpg.jpg",category:"crafts",isFeatured:true,isPublished:true,publishedAt:date},
    {slug:makers,titleAr:"مذكرات صانع",titleEn:"Notes from a small stall",contentAr:"حكاية بسطة.",contentEn:"A practical guide for a new stall.",coverImage:"/images/story/story-part-2.jpg.jpg",category:"store-management",isPublished:true,publishedAt:date},
    {slug:markets,titleAr:"تفاصيل السوق",titleEn:"A morning in the souk",contentAr:"حكاية السوق.",contentEn:"An early visit to the souk.",coverImage:"/images/story/story-part-1.jpg.jpg",category:"success-stories",isPublished:true,publishedAt:date},
    {slug:original,titleAr:"مقال باللغة العربية",contentAr:"نص أصلي بالعربية.",category:"platform-news",isPublished:true,publishedAt:date},
    {slug:draft,titleAr:"مسودة خاصة",titleEn:"Private editorial draft",contentAr:"هذه مسودة.",category:"store-management",isPublished:false,publishedAt:date},
  ]});
  browser = await chromium.launch({executablePath:process.env.BASTAH_TEST_CHROMIUM || undefined});
  for (const width of [390,820,1440]) {
    const page = await browser.newPage({viewport:{width,height:950},reducedMotion:"reduce"});
    await page.route("**/*", route=>new URL(route.request().url()).origin===base.origin?route.continue():route.abort());
    const navigate = path => page.goto(new URL(path,base).href,{waitUntil:"domcontentloaded"});
    const noOverflow = () => page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1);
    await navigate("/en/story");
    await page.getByRole("heading",{name:"From Saudi homes to the souk.",level:1}).waitFor();
    assert.ok(await noOverflow());
    const heroImage = page.getByAltText("Makers and visitors meeting beneath the arches of a traditional Saudi souk");
    await heroImage.evaluate(img=>img.decode());
    await page.getByRole("link",{name:"The makers",exact:true}).click();
    assert.equal(new URL(page.url()).hash,"#behind-the-stall");
    await page.getByRole("heading",{name:"More than a product",exact:true}).waitFor();
    if (process.env.BASTAH_SCREENSHOTS && [390,1440].includes(width)) {
      await page.getByRole("heading",{level:1}).scrollIntoViewIfNeeded();
      await page.screenshot({path:`${process.env.BASTAH_SCREENSHOTS}/story-${width}.jpg`});
    }
    await page.getByRole("link",{name:"Read the Bastah Journal",exact:true}).click();
    await page.getByRole("heading",{name:"The Bastah Journal",level:1}).waitFor();
    assert.ok(await noOverflow());
    const journal = page.getByRole("region",{name:"Journal articles"});
    assert.equal(await journal.getByRole("heading",{name:"Private editorial draft"}).count(),0);
    const feature = journal.getByRole("link",{name:/At the maker’s worktable/});
    await feature.locator("img").evaluate(img=>img.decode());
    if (process.env.BASTAH_SCREENSHOTS && [390,1440].includes(width)) await page.screenshot({path:`${process.env.BASTAH_SCREENSHOTS}/journal-${width}.jpg`});
    await feature.click();
    await page.getByRole("heading",{name:"At the maker’s worktable",level:1}).waitFor();
    assert.ok(await page.getByText("The second paragraph stays easy to read on a phone.",{exact:true}).isVisible());
    assert.ok(await noOverflow());
    await page.getByRole("link",{name:"Back to the journal",exact:true}).click();
    await page.getByRole("link",{name:/مقال باللغة العربية/}).click();
    await page.getByText("An English translation is not yet available. Read the Arabic text below.",{exact:true}).waitFor();
    assert.equal(await page.getByText("نص أصلي بالعربية.",{exact:true}).evaluate(el=>el.closest("[lang]").lang),"ar");
    const response = await navigate("/en/blog/"+draft);
    assert.equal(response?.status(),404);
    await page.close();
  }
  console.log("English story and journal passed at 390/820/1440px: images, navigation, original-language fallback, and unpublished article privacy.");
} finally {
  await browser?.close();
  await dbClient.blogPost.deleteMany({where:{slug:{in:[slug,draft,original,makers,markets]}}});
  await dbClient.$disconnect();
}
