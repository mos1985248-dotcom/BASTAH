// Local-only; every support submission, email and third-party call is intercepted.
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const base = new URL(process.env.BASTAH_TEST_URL || "http://127.0.0.1:3000");
assert.ok(["localhost", "127.0.0.1"].includes(base.hostname), "loopback fixture only");
const { chromium } = createRequire(process.env.BROWSER_FIXTURE_DEPS + "/package.json")("playwright");
const reference = "TKT-ABCDEF0123456789";
for (const locale of ["ar", "en"]) {
  const en = locale === "en";
  const prefix = en ? "/en" : "";
  const browser = await chromium.launch({ executablePath: process.env.BASTAH_TEST_CHROMIUM || undefined,
    args: process.env.BASTAH_TEST_CHROMIUM ? ["--single-process", "--disable-dev-shm-usage"] : [],
  });
  try {
    const page = await browser.newPage({ viewport: { width: en ? 1440 : 390, height: 850 }, reducedMotion: "reduce" });
    page.setDefaultTimeout(18000);
    const posts = [];
    let chatPosts = 0;
    await page.route("**/*", async route => {
      const req = route.request();
      const url = new URL(req.url());
      if (url.origin !== base.origin) return route.abort();
      if (!url.pathname.startsWith("/api/")) return route.continue();
      if (url.pathname === "/api/public/munira/tickets" && req.method() === "GET") return route.fulfill({ json: { slaText: null, email: "support@example.test", whatsappNumber: null } });
      if (url.pathname === "/api/public/munira/tickets") {
        const payload = req.postDataJSON(); posts.push(payload);
        return posts.length === 1 ? route.fulfill({ status: 503, json: {} })
          : route.fulfill({ status: 201, json: { ticketNumber: reference, replyChannel: payload.replyChannel } });
      }
      if (url.pathname === "/api/public/munira") {
        chatPosts++;
        return route.fulfill({ json: { text: "Fixture answer.", links: [] } });
      }
      return route.fulfill({ status: 404, json: {} });
    });
    const ui = {
      title: en ? "Support request" : "طلب دعم", topic: en ? "Topic" : "نوع الطلب", reply: en ? "Reply by" : "وسيلة الرد",
      phone: en ? "Saudi mobile number" : "رقم الجوال السعودي للرد", email: en ? "Reply email" : "البريد الإلكتروني للرد",
      issue: en ? "Describe the issue" : "وصف المشكلة", submit: en ? "Send support request" : "إرسال طلب الدعم",
      consent: en ? "I agree to send these details to support." : "أوافق على إرسال هذه البيانات إلى الدعم.",
      track: en ? "Track a ticket" : "متابعة التذكرة",
    };
    async function populate(scope, channel, issue) {
      await scope.getByLabel(ui.topic, { exact: true }).selectOption("billing");
      await scope.getByLabel(ui.reply, { exact: true }).selectOption(channel);
      await scope.getByLabel(channel === "email" ? ui.email : ui.phone, { exact: true }).fill(channel === "email" ? "fixture@example.test" : "٠٥١٢٣٤٥٦٧٨");
      await scope.getByRole("textbox", { name: ui.issue, exact: true }).fill(issue);
      await scope.getByRole("checkbox", { name: new RegExp(ui.consent) }).check();
    }

    const hydrated = page.waitForResponse(response => new URL(response.url()).pathname === "/api/public/munira/tickets" && response.request().method() === "GET");
    await page.goto(base.origin + prefix + "/support", { waitUntil: "domcontentloaded" });
    await hydrated;
    await page.getByRole("heading", { name: ui.title, exact: true }).waitFor();
    assert.ok(await page.getByText(en ? "Do not enter your card number, password, or verification code." : "لا تكتب رقم البطاقة أو كلمة المرور أو رمز التحقق.", { exact: true }).isVisible());
    const description = "A synthetic support request";
    await populate(page, "phone", description);
    await page.getByText(`${description.length} / 1800`, { exact: true }).waitFor();
    await page.getByRole("button", { name: ui.submit, exact: true }).click();
    await page.getByRole("alert").getByText("support@example.test").waitFor();
    assert.equal(await page.getByRole("textbox", { name: ui.issue, exact: true }).inputValue(), description);
    await page.getByRole("button", { name: ui.submit, exact: true }).click();
    const success = page.getByRole("status").filter({ hasText: reference });
    await success.waitFor();
    assert.equal(await success.getByRole("link", {name: ui.track, exact: true}).getAttribute("href"), prefix + "/support/track?ref=" + reference);
    assert.equal(posts[0].source, "public_support");
    assert.equal(posts[0].contact, "+966512345678");
    assert.equal(posts[0].attachTranscript, false);
    assert.ok(!("transcript" in posts[0]));

    await page.goto(base.origin + prefix + "/faq", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: en ? "Ask Munira" : "اسأل منيرة", exact: true }).click();
    const modal = page.getByRole("dialog");
    await modal.getByRole("textbox", { name: en ? "Your message to Munira" : "رسالتك إلى منيرة", exact: true }).fill("A mocked question from chat");
    await modal.getByRole("button", { name: en ? "Send message" : "إرسال الرسالة", exact: true }).click();
    await modal.getByText("Fixture answer.").waitFor();
    await modal.getByRole("button", { name: en ? "Support" : "الدعم", exact: true }).click();
    assert.equal(await modal.getByRole("textbox", { name: ui.issue, exact: true }).inputValue(), "A mocked question from chat");
    await modal.getByText(en ? "Answers from our FAQs and policies" : "إجابات من الأسئلة الشائعة والسياسات", { exact: true }).click();
    await modal.getByRole("textbox", { name: en ? "Support question" : "سؤال للدعم", exact: true }).fill(en ? "How can I reset my password?" : "ما طرق الدفع المتاحة؟");
    await modal.getByRole("button", { name: en ? "Show answer" : "عرض الإجابة", exact: true }).click();
    await modal.getByRole("link", { name: en ? "Reset password" : "سياسة الدفع", exact: true }).waitFor();
    assert.equal(chatPosts, 1, "the support guide answers without public AI endpoint");
    const unknown = en ? "Can you check my specific exception?" : "هذه مشكلة غير معروفة";
    await modal.getByRole("textbox", { name: en ? "Support question" : "سؤال للدعم", exact: true }).fill(unknown);
    await modal.getByRole("button", { name: en ? "Show answer" : "عرض الإجابة", exact: true }).click();
    await modal.getByRole("button", { name: en ? "Use question as the description" : "استخدام السؤال في الوصف", exact: true }).click();
    assert.equal(await modal.getByRole("textbox", { name: ui.issue, exact: true }).inputValue(), unknown);
    await populate(modal, "email", unknown);
    const transcriptConsent = modal.getByRole("checkbox", { name: en ? /excerpt from the earlier conversation/ : /إرفاق مقتطف/ });
    assert.equal(await transcriptConsent.isChecked(), false);
    if (en) await transcriptConsent.check();
    await modal.getByRole("button", { name: ui.submit, exact: true }).click();
    await modal.getByRole("status").filter({ hasText: reference }).waitFor();
    assert.equal(posts[2].source, "munira");
    assert.equal(posts[2].attachTranscript, en);
    assert.equal("transcript" in posts[2], en);
    console.log(`Public support + Munira intake passed for ${locale}`);
  } finally { await browser.close(); }
}
