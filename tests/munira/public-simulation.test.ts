import assert from "node:assert/strict";
import { test } from "node:test";
import { helpArticle, publicKnowledge, storeSearch } from "../../lib/munira/public-guide";
import { planIntent } from "../../lib/munira/public-plans";
import { safeGapQuestion } from "../../lib/munira/public-gap";

const cases: { question: string; expected: string; actual: () => string }[] = publicKnowledge.map(item => ({
  question: item.question,
  expected: item.answer,
  actual: () => helpArticle(item.question)?.answer ?? "",
}));

const dialect: [string, string][] = [
  ["ماهي بسطة مارت", "ما هي بسطة مارت؟"], ["وش فكرة بسطة مارت؟", "ما هي بسطة مارت؟"],
  ["شنو بسطة مارت؟", "ما هي بسطة مارت؟"], ["يعني ايه بسطة مارت؟", "ما هي بسطة مارت؟"],
  ["ابي افتح بسطة", "كيف أفتح بسطتي؟"], ["كيف اسجل كبائع؟", "كيف أفتح بسطتي؟"],
  ["هل فتح البسطة مجاني؟", "هل أستطيع البدء مجانًا؟"], ["وين شحنتي؟", "كيف أتتبع الشحنة؟"],
  ["وين طلبي؟", "كيف أتابع طلبي؟"], ["كم سعر التوصيل؟", "كيف تُحسب تكلفة الشحن؟"],
  ["وش دفاتري؟", "ما هي منيرة ودفاتري؟"], ["كيف اكلم خدمة العملاء؟", "كيف أحصل على المساعدة؟"],
];
for (const [question, expected] of dialect) cases.push({ question, expected, actual: () => helpArticle(question)?.question ?? "" });

const searches: [string, string, string][] = [
  ["عايز بسطة فى حائل تبيع تمر","حائل","تمر"], ["أبغى عسل في جدة","جدة","عسل"],
  ["أريد بخور في الرياض","الرياض","بخور"], ["وين ألاقي قهوة في مكة","مكة","قهوه"],
  ["أبغى بسطة في أبها تبيع سمن","أبها","سمن"], ["أبحث عن عطر في الدمام","الدمام","عطر"],
  ["عايز متجر في تبوك يبيع حناء","تبوك","حناء"], ["أبغى بسطة تبيع دبس في بريدة","بريدة","دبس"],
  ["أبي معمول في الطائف","الطائف","معمول"], ["ادور على فخار في الخبر","الخبر","فخار"],
  ["عايز بسطة في حايل عندها هيل","حائل","هيل"], ["أريد سجاد في القصيم","القصيم","سجاد"],
  ["أبغى بسطة في المدينة المنورة تبيع عبايات","المدينة المنورة","عبايات"],
  ["أبغى متجر يبيع فوانيس في مدينة ينبع","مدينه ينبع","فوانيس"],
  ["طيب في بريدة؟","بريدة","تمر"], ["طيب في حائل؟","حائل","قهوه"],
];
for (const [question, city, product] of searches) cases.push({
  question, expected: city + "|" + product,
  actual: () => {
    const result = storeSearch(question, [], question.startsWith("طيب") ? product : undefined);
    return result ? result.city + "|" + result.product : "";
  },
});

const plans: [string, string][] = [
  ["وش الباقات المتاحة؟","all"], ["كم يكلفني؟","all"], ["طيب المجانية كم منتج؟","FREE"],
  ["باقات نمو؟","STARTER"], ["كم اشتراك انطلاق؟","GROWTH"], ["باقة ازدهار كم سنويًا؟","PRO"],
  ["إلغاء الاشتراك","none"], ["كم عمولة بسطة؟","none"], ["طيب البداية","FREE"], ["عدد منتجات المجانية؟","FREE"],
];
for (const [question, expected] of plans) cases.push({ question, expected, actual: () => {
  const result = planIntent(question, { topic: "plans" });
  return result ? result.codes.join(",") || "all" : "none";
}});

for (const question of [
  "كم دفاتري لحسابي", "كيف أغير رقم الجوال في التسجيل", "وين عنواني في التوصيل",
  "ما حالة الشحن للطلب ١٢٣", "كيف الدفع على بطاقتي", "وش رمز التحقق للتسجيل",
  "متى شحنتي في الشحن", "هل أشارك بريدي مع الدعم في بسطة مارت", "كيف أطلع أرباح متجر الغير في دفاتري",
  "كم قيمة إيرادات تاجر آخر في بسطة مارت",
]) cases.push({ question, expected: "not-stored", actual: () => safeGapQuestion(question) ? "stored" : "not-stored" });

test("100 distinct public questions exercise the deterministic routing and privacy paths", () => {
  assert.equal(cases.length, 100);
  assert.equal(new Set(cases.map(item => item.question)).size, 100);
  const results = cases.map(({ question, expected, actual }) => {
    const result = actual();
    return { question, expected, actual: result, status: result === expected ? "PASS" : "FAIL" };
  });
  if (process.env.MUNIRA_SIMULATION_REPORT === "1") for (const result of results) console.log(JSON.stringify(result));
  assert.deepEqual(results.filter(result => result.status === "FAIL"), []);
});
