import { test } from "node:test";
import assert from "node:assert/strict";
import { formatNumber, formatCount, shippingFeeCopy } from "../../lib/i18n/format";

test("Arabic and British English digits are independent of the data", () => {
  assert.equal(formatNumber(49.5, "ar"), "٤٩٫٥");
  assert.equal(formatNumber(49.5, "en"), "49.5");
  assert.equal(formatNumber(4, "ar", { minimumFractionDigits: 1, maximumFractionDigits: 1 }), "٤٫٠");
});
test("Arabic product counts use the correct grammatical category", () => {
  assert.deepEqual([0,1,2,3,10,11,100].map(n => formatCount(n, "product")), ["لا توجد منتجات","منتج واحد","منتجان","٣ منتجات","١٠ منتجات","١١ منتجًا","١٠٠ منتج"]);
  assert.equal(formatCount(2, "product", "en"), "2 products");
});
test("shipping wording is derived from the provided fee and is carrier-neutral", () => {
  assert.match(shippingFeeCopy(3, "ar"), /٣ ريالات لكل شحنة عبر شركات الشحن/);
  assert.match(shippingFeeCopy(7, "en"), /shipping fee of SAR 7 per shipment/);
  assert.doesNotMatch(shippingFeeCopy(3, "ar"), /ساري|الخارجية/);
});

test("order and Munira quota labels use Arabic dual and plural forms", () => {
  assert.equal(formatCount(2, "order"), "طلبان");
  assert.equal(formatCount(5, "order"), "٥ طلبات");
  assert.equal(formatCount(2, "message"), "رسالتان");
  assert.equal(formatCount(5, "message"), "٥ رسائل");
  assert.equal(formatCount(30, "message"), "٣٠ رسالة");
  assert.equal(formatCount(3, "image"), "٣ صور");
  assert.equal(formatCount(1, "image", "en"), "1 image");
});

test("market and storefront counts use appropriate nouns", () => {
  assert.equal(formatCount(2, "stall"), "بسطتان");
  assert.equal(formatCount(4, "stall"), "٤ بسطات");
  assert.equal(formatCount(3, "review"), "٣ مراجعات");
  assert.equal(formatCount(2, "year"), "سنتان");
  assert.equal(formatCount(11, "year"), "١١ سنة");
  assert.equal(formatCount(2, "stall", "en"), "2 stalls");
});
