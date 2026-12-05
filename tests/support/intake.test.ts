import assert from "node:assert/strict";
import { test } from "node:test";
import { normalizeSupportContact } from "../../lib/support/contact";
import { supportFreeText, supportIntakeInput, supportPriority } from "../../lib/support/intake";
import { redactSupportText } from "../../lib/support/redaction";
import { getPublicSupportSettings } from "../../lib/support/settings";

const payload = {
  source: "munira",
  category: "billing",
  replyChannel: "email",
  contact: " Help@example.com ",
  message: "خُصم المبلغ ولم يتأكد الطلب",
  confirm: true,
};

test("support accepts one chosen valid contact, rejects unknown inputs, honors consent, and keeps legacy submissions", () => {
  assert.equal(supportIntakeInput.safeParse(payload).success, true);
  assert.equal(supportIntakeInput.safeParse({ ...payload, replyChannel: "phone", contact: "٠٥٥١٢٣٤٥٦٧" }).success, true);
  assert.equal(supportIntakeInput.safeParse({ ...payload, contact: "not-an-email" }).success, false);
  assert.equal(supportIntakeInput.safeParse({ ...payload, contact: "" }).success, false);
  assert.equal(supportIntakeInput.safeParse({ ...payload, confirm: false }).success, false);
  assert.equal(supportIntakeInput.safeParse({ ...payload, message: "مختصر" }).success, false);
  assert.equal(supportIntakeInput.safeParse({ ...payload, category: "admin" }).success, false);
  assert.equal(supportIntakeInput.safeParse({ ...payload, userId: "different-user" }).success, false);
  assert.equal(supportIntakeInput.safeParse({ email: "guest@example.com", message: payload.message, confirm: true }).success, true);
});

test("contact values normalize canonically for contact rate limits and exact tracking", () => {
  assert.equal(normalizeSupportContact("email", payload.contact), "help@example.com");
  assert.equal(normalizeSupportContact("phone", "٠٥٥ ١٢٣ ٤٥٦٧"), "+966551234567");
  assert.equal(normalizeSupportContact("phone", "۰۰۴۴ ۷۷۰۰ ۹۰۰۱۲۳"), "+447700900123");
  assert.equal(normalizeSupportContact("phone", "0000"), null);
});

test("card-like digits are redacted before storage across common digit sets and separators", () => {
  const cards = ["4111-1111-1111-1111", "٤١١١ ١١١١ ١١١١ ١١١١", "۴۱۱۱ ۱۱۱۱–۱۱۱۱.۱۱۱۱", "4111111111111123"];
  for (const card of cards) {
    assert.equal(redactSupportText(`المشكلة تخص ${card} فقط`), "المشكلة تخص [رقم محجوب] فقط");
  }
  assert.equal(redactSupportText("مرجع الطلب BM-123456"), "مرجع الطلب BM-123456");
  assert.equal(redactSupportText("OTP: 112233؛ لا يصل"), "OTP: [محتوى محجوب]؛ لا يصل");
  assert.equal(redactSupportText('password = "do not save this password"'), "password = [محتوى محجوب]");
});

test("no transcript is included unless separately approved and all saved text is redacted", () => {
  const input = { ...payload, name: "4111 1111 1111 1111", orderReference: "۴۱۱۱–۱۱۱۱–۱۱۱۱–۱۱۱۱", transcript: "كلمة المرور: example-only" };
  const unapproved = supportFreeText(input);
  assert.equal(unapproved.transcript, null);
  assert.equal(unapproved.requesterName, "[رقم محجوب]");
  assert.equal(unapproved.orderReference, "[رقم محجوب]");
  assert.equal(supportFreeText({ ...input, attachTranscript: true }).transcript, "كلمة المرور: [محتوى محجوب]");
});

test("charged without confirmation is urgent but routine billing is not", () => {
  assert.equal(supportPriority("خُصم المبلغ ولم يتأكد الطلب"), "URGENT");
  assert.equal(supportPriority("I was charged, but my order was not confirmed."), "URGENT");
  assert.equal(supportPriority("ما هي طرق الدفع المتاحة؟"), "MEDIUM");
});

test("unconfigured or invalid contact settings do not invent publicly displayed values", () => {
  const keys = ["SUPPORT_SLA_TEXT", "SUPPORT_EMAIL", "WHATSAPP_NUMBER"] as const;
  const before = Object.fromEntries(keys.map(key => [key, process.env[key]]));
  try {
    keys.forEach(key => delete process.env[key]);
    assert.deepEqual(getPublicSupportSettings(), { slaText: null, email: null, whatsappNumber: null });
    process.env.SUPPORT_EMAIL = "bad-email";
    process.env.WHATSAPP_NUMBER = "0512345678";
    process.env.SUPPORT_SLA_TEXT = " حسب ساعات العمل ";
    assert.deepEqual(getPublicSupportSettings(), {
      slaText: "حسب ساعات العمل", email: null, whatsappNumber: "+966512345678",
    });
  } finally {
    keys.forEach(key => {
      const prior = before[key];
      if (prior == null) delete process.env[key]; else process.env[key] = prior;
    });
  }
});
