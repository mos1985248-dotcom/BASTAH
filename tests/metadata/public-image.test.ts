import assert from "node:assert/strict";
import test from "node:test";
import { canOptimizePublicImage } from "../../lib/public-image";
import { createRequire } from "node:module";
const config = createRequire(import.meta.url)("../../next.config.js");

test("only bundled and public catalog images use the Next image optimizer", () => {
  assert.equal(canOptimizePublicImage("/demo-stalls/qassim/cover.webp"), true);
  assert.equal(canOptimizePublicImage("/images/blog/startup.webp"), true);
  assert.equal(canOptimizePublicImage("https://demo.supabase.co/storage/v1/object/public/basita-media/products/a/b.webp"), true);
  for (const src of [
    "https://merchant.example/cover.webp",
    "/images/../placeholder.png",
    "https://demo.supabase.co.example.com/storage/v1/object/public/basita-media/products/a/b.webp",
    "https://demo.supabase.co/storage/v1/object/private/basita-media/products/a/b.webp",
  ]) assert.equal(canOptimizePublicImage(src), false);
});

test("optimizer variants are capped at 1080 pixels", () => {
  assert.equal(Math.max(...config.images.deviceSizes, ...config.images.imageSizes), 1080);
  assert.ok(config.images.imageSizes.every((width: number) => width < config.images.deviceSizes[0]));
});
