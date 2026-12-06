import { test } from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { imageGenerationEnabled, imagePlanLimits, imageUsagePeriod } from "../../lib/munira/image-policy";
import { labelGeneratedImage } from "../../lib/munira/image-disclosure";
import { englishPlanCard } from "../../lib/i18n/plan-en";
import { muniraImageLabel, publicPlanBadgeAr, type PlanConfig } from "../../components/pricing/plan-types";

test("AR and EN plan copy use the same quotas as the studio policy", () => {
  const previous = process.env.IMAGE_GENERATION_ENABLED;
  try {
    for (const enabled of [false, true]) {
      process.env.IMAGE_GENERATION_ENABLED = String(enabled);
      assert.equal(imageGenerationEnabled(), enabled);
      for (const [plan, limit] of Object.entries(imagePlanLimits)) {
        const config: PlanConfig = {
          plan: plan as PlanConfig["plan"], nameAr: "", taglineAr: null, badgeAr: null,
          priceMonthly: 0, priceYearly: 0, maxProducts: null, hasDaftari: false, hasAIFeatures: false,
          featuresAr: [], muniraMonthlyImages: 5,
        };
        const ar = muniraImageLabel(config);
        const en = englishPlanCard(config).features[2];
        if (enabled) {
          assert.equal(ar, plan === "FREE" ? "3 صور تجريبية" : `${limit} صورة شهريًا`);
          assert.equal(en, plan === "FREE" ? "3 trial images" : `${limit} images per month`);
        } else {
          assert.match(ar, /عند التفعيل$/);
          assert.match(en, /coming soon\)$/);
        }
        if (plan === "GROWTH") {
          assert.equal(publicPlanBadgeAr(config), "الأنسب للبداية");
          assert.equal(englishPlanCard(config).badge, "Best for getting started");
        }
      }
    }
    assert.deepEqual(imageUsagePeriod("FREE", "2027-01"), { plan: "FREE" });
    assert.deepEqual(imageUsagePeriod("GROWTH", "2027-01"), { window: "2027-01" });
  } finally {
    if (previous === undefined) delete process.env.IMAGE_GENERATION_ENABLED;
    else process.env.IMAGE_GENERATION_ENABLED = previous;
  }
});

test("disclosure is embedded in the exported image pixels", async () => {
  const source = await sharp({ create: { width: 800, height: 500, channels: 3, background: "#f5b43e" } }).webp().toBuffer();
  const labelled = await labelGeneratedImage(source);
  const { width, height, format } = await sharp(labelled).metadata();
  assert.deepEqual({ width, height, format }, { width: 800, height: 500, format: "webp" });
  const pixels = await sharp(labelled).extract({ left: 550, top: 440, width: 245, height: 56 }).raw().toBuffer();
  let dark = 0;
  let white = 0;
  for (let i = 0; i < pixels.length; i += 3) {
    if (pixels[i] < 90 && pixels[i + 1] < 90 && pixels[i + 2] < 90) dark++;
    if (pixels[i] > 223 && pixels[i + 1] > 223 && pixels[i + 2] > 223) white++;
  }
  assert(dark > 200 && white > 30, "badge has a dark backing and light lettering");
});
