import { englishShoppingPrompts } from "./english-shopping-guide";

const commonArabicSuggestions = [
  ["ما هي بسطة مارت؟", "ما هي بسطة مارت؟"],
  ["كيف أفتح بسطتي؟", "كيف أفتح بسطتي؟"],
  ["الباقات والأسعار", "ما الباقات المتاحة؟"],
] as const;

export const publicMuniraCopy = {
  ar: {
    label: "اسأل منيرة", name: "منيرة", subtitle: "مساعدة بسطة مارت", close: "إغلاق النافذة",
    reset: "محادثة جديدة", back: "العودة للمحادثة", contact: "تواصل مع فريق الدعم",
    ticket: "أُرسلت التذكرة إلى فريق الدعم. رقمها", email: "البريد الإلكتروني للرد", issue: "وصف المشكلة",
    consent: "أوافق على إرسال هذه البيانات إلى فريق الدعم.", submitting: "جارٍ الإرسال…", submit: "إرسال التذكرة",
    log: "المحادثة مع منيرة", greeting: "حياك الله! معك منيرة، كيف أخدمك اليوم؟", introduction: "اكتب لي وش بخاطرك.",
    suggestions: "اقتراحات", prompts: commonArabicSuggestions, retry: "إعادة المحاولة", typing: "منيرة تكتب…",
    options: "خيارات المساعدة", chat: "دردشة", draft: "ساعديني أفتح بسطتي", support: "الدعم", message: "رسالتك إلى منيرة",
    draftPrompt: "اسم بسطتك، وش تبيع، وإيش يميزها؟", prompt: "اكتب رسالتك لمنيرة…", send: "إرسال الرسالة",
    clipboard: "تعذّر النسخ تلقائيًا. يمكنك تحديد النص ونسخه.", copy: "نسخ المسودة", soldOut: "نفدت الكمية",
    error: "تعذّر الاتصال. حاول مرة أخرى.",
    welcomeTitle: "حياك في بسطة مارت!",
    welcomeText: "أنا منيرة. إذا تدور على هدية أو بسطة معيّنة، اسألني.",
    dismissWelcome: "إخفاء ترحيب منيرة", welcomeSound: "صوت ترحيب منيرة",
  },
  en: {
    label: "Ask Munira", name: "Munira", subtitle: "Your Bastah Mart shopping guide", close: "Close chat",
    reset: "New conversation", back: "Back to chat", contact: "Contact support",
    ticket: "Your ticket was sent to support. Reference:", email: "Email for a reply", issue: "Describe the issue",
    consent: "I agree to share these details with the support team.", submitting: "Sending…", submit: "Send ticket",
    log: "Conversation with Munira", greeting: "Welcome to the souk! I’m Munira.",
    introduction: "Ask me about Saudi gifts, local stalls, delivery or pickup.",
    suggestions: "Suggested questions", prompts: englishShoppingPrompts.map(question => [question, question] as const),
    retry: "Try again", typing: "Munira is finding an answer…", options: "Help options", chat: "Chat",
    draft: "Start a stall", support: "Support", message: "Your message to Munira", draftPrompt: "Your stall’s name and what it sells",
    prompt: "Ask a shopping question…", send: "Send message",
    clipboard: "Couldn't copy automatically. Select the text to copy it.", copy: "Copy draft", soldOut: "Out of stock",
    error: "Couldn't connect. Please try again.",
    welcomeTitle: "Welcome to the souk!",
    welcomeText: "I’m Munira. Looking for a Saudi gift or a local stall? Just ask.",
    dismissWelcome: "Dismiss Munira’s welcome", welcomeSound: "Munira welcome sound",
  },
} as const;
