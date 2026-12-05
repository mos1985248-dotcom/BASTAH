/** Fixed public help answers. User text selects an answer, never instructions or output. */
export type SupportLocale = "ar" | "en";

type Article = { test: RegExp; text: string; href: string; label: string };

const help: Record<SupportLocale, Article[]> = {
  ar: [
    { test: /^(كيف (اتابع|اتتبع) (طلبي|الشحنه|شحنه|الطلب)|وين (طلبي|شحنتي))$/, text: "تظهر حالة الطلب في حسابك. للشراء كزائر، استخدم رابط المتابعة الذي ظهر بعد إتمام الطلب.", href: "/faq", label: "الأسئلة الشائعة" },
    { test: /^(ما (هي )?طرق الدفع( المتاحه)?|وش طرق الدفع|كيف ادفع)$/, text: "تختلف طرق الدفع حسب البسطة. تظهر الخيارات المتاحة قبل تأكيد الطلب.", href: "/payment-policy", label: "سياسة الدفع" },
    { test: /^(كيف تحسب تكلفه الشحن|كم تكلفه الشحن|كم سعر التوصيل)$/, text: "تعتمد تكلفة الشحن على الوجهة والمنتجات وإعدادات البسطة أو الناقل. تظهر التكلفة قبل التأكيد.", href: "/shipping-policy", label: "سياسة الشحن" },
    { test: /^(هل استطيع ارجاع المنتج|وش سياسه الاسترجاع|كيف ارجع المنتج)$/, text: "توضح سياسة الاسترجاع الحالات والخطوات. إذا لم تجد جوابًا لحالتك، يمكنك إرسال طلب دعم.", href: "/returns-policy", label: "سياسة الاسترجاع" },
    { test: /^(نسيت كلمه المرور( ماذا افعل)?|كيف استعيد كلمه المرور|كيف استرجع كلمه المرور)$/, text: "تتوفر استعادة كلمة المرور من صفحة تسجيل الدخول. لا تشارك كلمة المرور أو رمز التحقق.", href: "/reset-password", label: "استعادة كلمة المرور" },
  ],
  en: [
    { test: /^((how (can|do) i )?(track|follow) (my|an) (order|shipment)|where is my order)$/, text: "Check your order status in your account. For a guest purchase, use the tracking link shown after checkout.", href: "/en/faq", label: "Frequently asked questions" },
    { test: /^(which payment methods are available|what payment methods (are available|can i use)|how (do|can) i pay)$/, text: "Payment options vary by stall. The available methods are shown before you confirm the order.", href: "/en/payment-policy", label: "Payment policy" },
    { test: /^(how are shipping costs calculated|how much (is shipping|does shipping cost))$/, text: "Shipping costs depend on the destination, products, and stall or carrier settings. The cost is shown before confirmation.", href: "/en/shipping-policy", label: "Shipping policy" },
    { test: /^(can i return (a|my|the) (product|item)|what is (the|your) (returns|return) policy)$/, text: "The returns policy explains eligible cases and next steps. Submit a support request if it does not answer your question.", href: "/en/returns-policy", label: "Returns policy" },
    { test: /^(i forgot my password|how (do|can) i reset my password)$/, text: "You can reset your password from the sign-in page. Do not share your password or verification code.", href: "/en/reset-password", label: "Reset password" },
  ],
};

export function supportAnswer(question: string, locale: SupportLocale) {
  if (question.length > 240) return null;
  const text = question.normalize("NFKC").toLowerCase()
    .replace(/[\u064B-\u065F\u0670ـ]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه")
    .replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
  const match = help[locale].find((article) => article.test.test(text));
  return match ? { text: match.text, href: match.href, label: match.label } : null;
}
