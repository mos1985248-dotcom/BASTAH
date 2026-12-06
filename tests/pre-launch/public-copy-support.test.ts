import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";

import { faqGroups } from "../../components/faq/faq-data";
import { BLOCKS_AFTER, HERO } from "../../components/story/story-content";
import { formatPlatformCopy, platformAuthorName } from "../../lib/brand";
import { faqGroupsEn } from "../../lib/i18n/editorial-en";
import { englishNotificationAction, privateSupportRequestHref } from "../../lib/i18n/notification-en";
import { englishHref } from "../../lib/i18n/public-routes";
import { operatorDetails } from "../../lib/operator-details";
import { isGeneratedStoryImage } from "../../lib/story-image-provenance";

test("guest checkout and the Saudi-only delivery scope are explicit in both languages", () => {
  const arabic = faqGroups.flatMap(group => group.items);
  assert.match(arabic.find(item => item.question.includes("الشراء دون"))!.answer, /الشراء كزائر بإدخال بيانات التوصيل، والتسجيل اختياري/);
  assert.match(arabic.find(item => item.question.includes("خارج السعودية"))!.answer, /^لا\./);
  assert.equal(arabic.find(item => item.question === "كيف أحصل على المساعدة؟")?.href, "/support");

  const arCorrection = arabic.find(item => item.question === "كيف أطلب تصحيح بياناتي أو حذفها؟")!;
  assert.equal(arCorrection.href, "/support");
  assert.match(arCorrection.answer, /للتحقق من الهوية/);

  const english = faqGroupsEn.flatMap(group => group.items);
  const enCorrection = english.find(([q]) => q === "How can I correct or delete my data?")!;
  assert.equal(enCorrection[2], "/en/support");
  assert.match(enCorrection[1], /identity verification/);
  assert.match(english.find(([q]) => q.includes("buy as a guest"))![1], /guest by entering your delivery details\. Registration is optional/);
  assert.match(english.find(([q]) => q.includes("outside Saudi Arabia"))![1], /^No\./);
  assert.match(english.find(([q]) => q === "How do I get help?")![1], /without an account/);
});

test("public support language switching keeps users on the equivalent route", () => {
  assert.equal(englishHref("/support"), "/en/support");
  assert.equal(englishHref("/support/track"), "/en/support/track");
});

test("operator footer only exposes approved, non-empty configured fields and preserves the locale", () => {
  assert.deepEqual(operatorDetails("ar", {}), []);
  assert.deepEqual(operatorDetails("en", { SITE_OPERATOR_NAME_AR: "اسم", SITE_OPERATOR_NAME_EN: " ", SITE_OPERATOR_VAT_NUMBER: "\n" }), []);
  assert.deepEqual(operatorDetails("ar", { SITE_OPERATOR_NAME_AR: " اسم معتمد ", SITE_OPERATOR_CR_NUMBER: "123" }), [
    { key: "name", label: "الجهة المشغّلة", value: "اسم معتمد" },
    { key: "registration", label: "السجل التجاري", value: "123" },
  ]);
});

test("story discloses only bundled images whose embedded C2PA asserts generation", () => {
  const assets = readdirSync("public/images/story");
  assert.equal(assets.length, 12);
  for (const file of assets) {
    const src = `/images/story/${file}`;
    assert.equal(isGeneratedStoryImage(src), true, src);
    const jpeg = readFileSync("public" + src);
    assert.ok(jpeg.includes(Buffer.from("Created by Google Generative AI")), src);
    assert.ok(jpeg.includes(Buffer.from("trainedAlgorithmicMedia")), src);
  }
  assert.equal(isGeneratedStoryImage("/images/story/unreviewed.jpg"), false);
  const copy = JSON.stringify([HERO, BLOCKS_AFTER]);
  assert.doesNotMatch(copy, /من المملكة إلى العالم|المغترب|العميل البعيد|متعدد اللغات/);
});

test("platform author labels do not claim a team or change real author names", () => {
  assert.equal(platformAuthorName("فريق بسطة مارت"), "بسطة مارت");
  assert.equal(platformAuthorName("فريق بسطة", "en"), "Bastah Mart");
  assert.equal(platformAuthorName("اسم المؤلف"), "اسم المؤلف");
  assert.equal(formatPlatformCopy("بدون فريق تصميم"), "بدون خدمات تصميم");
});

test("English support notifications open the matching signed-in ticket", () => {
  assert.deepEqual(englishNotificationAction({ href: "/dashboard/support?ticket=test-ticket", label: "فتح طلب الدعم" }), {
    href: "/en/support/requests/test-ticket", label: "Open support request",
  });
  assert.equal(privateSupportRequestHref("/dashboard/support?ticket=../other"), null);
  assert.equal(privateSupportRequestHref("/dashboard/support?ticket=one&other=two"), null);
  assert.deepEqual(englishNotificationAction({ href: "/dashboard/orders/fixture", label: "فتح الطلب" }), {
    href: "/dashboard/orders/fixture", label: "Open order",
  });
});
