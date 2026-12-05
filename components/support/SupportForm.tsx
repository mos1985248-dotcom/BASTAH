"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { api, ApiError } from "@/lib/api-client";
import { normalizeSaudiMobile } from "@/lib/phone";
import { supportAnswer, type SupportLocale } from "@/lib/munira/support-guide";
import s from "./support-form.module.css";

const endpoint = "/api/public/munira/tickets";
const MIN = 10;
const MAX = 1800;

export const supportCopy = {
  ar: {
    title: "طلب دعم", intro: "يمكن إرسال طلب دعم أو متابعة تذكرة موجودة من دون تسجيل الدخول.",
    select: "اختر نوع الطلب", category: "نوع الطلب", categories: ["طلب", "دفع", "بسطتي", "تقني", "أخرى"],
    order: "رقم الطلب (اختياري)", name: "الاسم (اختياري)", method: "وسيلة الرد", email: "بريد إلكتروني", phone: "جوال", emailInput: "البريد الإلكتروني للرد", phoneInput: "رقم الجوال السعودي للرد",
    issue: "وصف المشكلة", warning: "لا تكتب رقم البطاقة أو كلمة المرور أو رمز التحقق.", limit: "من 10 إلى 1800 حرفًا.",
    consent: "أوافق على إرسال هذه البيانات إلى الدعم.", privacy: "سياسة الخصوصية", transcript: "أوافق أيضًا على إرفاق مقتطف من المحادثة السابقة (اختياري).",
    submit: "إرسال طلب الدعم", busy: "جارٍ الإرسال…", error: "تعذّر إرسال طلب الدعم. الوصف ما زال موجودًا، ويمكن إعادة المحاولة.",
    checkFields: "تعذّر قبول الطلب. يرجى مراجعة البيانات والموافقة قبل إعادة المحاولة.",
    limited: "تم بلوغ حد طلبات الدعم. يمكن إعادة المحاولة لاحقًا.",
    fallback: "وسائل التواصل المعتمدة:", whatsappLabel: "واتساب الدعم", formLabel: "طلب الدعم", received: "وصلنا طلبك", reference: "رقم التذكرة:",
    reply: (channel: string, sla: string) => `وصلنا طلبك، وسنردّ عبر ${channel}${sla ? " " + sla : ""}.`,
    track: "متابعة التذكرة", guideTitle: "إجابات من الأسئلة الشائعة والسياسات", askLabel: "سؤال للدعم", ask: "عرض الإجابة", unknown: "لا توجد إجابة مؤكدة لهذا السؤال. يمكنك إرساله في طلب الدعم أدناه.",
    useQuestion: "استخدام السؤال في الوصف", faq: "الأسئلة الشائعة",
  },
  en: {
    title: "Support request", intro: "Send a support request or track an existing ticket without signing in.",
    select: "Select a topic", category: "Topic", categories: ["Order", "Payment", "My stall", "Technical issue", "Other"],
    order: "Order reference (optional)", name: "Name (optional)", method: "Reply by", email: "Email", phone: "Mobile", emailInput: "Reply email", phoneInput: "Saudi mobile number",
    issue: "Describe the issue", warning: "Do not enter your card number, password, or verification code.", limit: "10 to 1800 characters.",
    consent: "I agree to send these details to support.", privacy: "Privacy policy", transcript: "I also agree to include an excerpt from the earlier conversation (optional).",
    submit: "Send support request", busy: "Sending…", error: "We couldn’t send the request. Your description is still here, so you can try again.",
    checkFields: "We couldn’t accept the request. Review your details and consent before trying again.",
    limited: "You’ve reached the support request limit. Please try again later.",
    fallback: "Official contact options:", whatsappLabel: "WhatsApp support", formLabel: "Support request", received: "We received your request", reference: "Ticket reference:",
    reply: (channel: string, sla: string) => `We received your request and will reply by ${channel}${sla ? " " + sla : ""}.`,
    track: "Track a ticket", guideTitle: "Answers from our FAQs and policies", askLabel: "Support question", ask: "Show answer", unknown: "There’s no confirmed answer to this question. You can send it in the support request below.",
    useQuestion: "Use question as the description", faq: "Frequently asked questions",
  },
} as const;

const categories = ["order", "billing", "stall", "technical", "other"] as const;
export type SupportConfig = { slaText?: string | null; email?: string | null; whatsappNumber?: string | null };
export type SupportResponse = SupportConfig & { ticketNumber: string; replyChannel: "email" | "phone" };
type Props = {
  locale: SupportLocale;
  source?: "munira" | "public_support";
  transcript?: string;
  initialDescription?: string;
  onBusyChange?: (busy: boolean) => void;
  onDescriptionChange?: (description: string) => void;
  receipt?: SupportResponse | null;
  onReceipt?: (receipt: SupportResponse) => void;
};

export default function SupportForm({ locale, source = "public_support", transcript = "", initialDescription = "", onBusyChange, onDescriptionChange, receipt, onReceipt }: Props) {
  const t = supportCopy[locale];
  const prefix = locale === "en" ? "/en" : "";
  const id = useId();
  const [category, setCategory] = useState("");
  const [order, setOrder] = useState("");
  const [name, setName] = useState("");
  const [method, setMethod] = useState<"email" | "phone">("email");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState(initialDescription.slice(0, MAX));
  const [confirm, setConfirm] = useState(false);
  const [acceptedTranscript, setAcceptedTranscript] = useState("");
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [error, setError] = useState("");
  const [localReceipt, setLocalReceipt] = useState<SupportResponse | null>(null);
  const submitted = receipt ?? localReceipt;
  const [config, setConfig] = useState<SupportConfig>({});
  const [question, setQuestion] = useState("");
  const [lastQuestion, setLastQuestion] = useState("");
  const answer = lastQuestion ? supportAnswer(lastQuestion, locale) : null;
  const changedFromChat = useRef(false);
  const hp = useRef<HTMLInputElement>(null);
  const mobile = normalizeSaudiMobile(phone);

  useEffect(() => {
    if (!initialDescription) return;
    setMessage(old => changedFromChat.current ? old : initialDescription.slice(0, MAX));
  }, [initialDescription]);

  useEffect(() => {
    let current = true;
    void api.get<SupportConfig>(endpoint).then(settings => {
      if (current && settings) setConfig(settings);
    }).catch(() => {});
    return () => { current = false; };
  }, []);

  function updateMessage(text: string) {
    changedFromChat.current = true;
    setMessage(text);
    onDescriptionChange?.(text);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busyRef.current || submitted) return;
    if (!confirm || !category || message.trim().length < MIN ||
      (method === "email" ? !email.trim() : !mobile)) {
      setError(t.checkFields);
      return;
    }
    busyRef.current = true; setBusy(true); setError(""); onBusyChange?.(true);
    try {
      const result = await api.post<SupportResponse>(endpoint, {
        source, category, orderReference: order.trim() || undefined, name: name.trim() || undefined,
        replyChannel: method, contact: method === "email" ? email.trim() : mobile,
        message: message.trim(), confirm, attachTranscript: !!transcript && transcript === acceptedTranscript,
        transcript: transcript && transcript === acceptedTranscript ? transcript : undefined,
        website: hp.current?.value ?? "",
      });
      if (!result?.ticketNumber) throw new Error("missing support receipt");
      setLocalReceipt(result); onReceipt?.(result); updateMessage(""); setEmail(""); setPhone(""); setName(""); setOrder("");
      setAcceptedTranscript(""); setConfirm(false);
    } catch (cause) {
      setError(cause instanceof ApiError && cause.status === 429 ? t.limited
        : cause instanceof ApiError && cause.status === 400 ? t.checkFields : t.error);
    } finally { busyRef.current = false; setBusy(false); onBusyChange?.(false); }
  }

  const track = prefix + "/support/track";
  if (submitted) {
    const replyChannel = (submitted.replyChannel ?? method) === "email" ? t.email : t.phone;
    return <div className={`${s.copy} ${s.success}`} role="status">
      <h3>{t.received}</h3>
      <p>{t.reference} <strong><bdi>{submitted.ticketNumber}</bdi></strong></p>
      <p>{t.reply(replyChannel, (submitted.slaText ?? config.slaText ?? "").trim())}</p>
      <a href={track + "?ref=" + encodeURIComponent(submitted.ticketNumber)}>{t.track}</a>
    </div>;
  }

  const supportEmail = config.email;
  const whatsapp = config.whatsappNumber?.replace(/^\+/, "");
  const hasEmail = typeof supportEmail === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(supportEmail);
  const hasWhatsapp = typeof whatsapp === "string" && /^\d{8,15}$/.test(whatsapp);

  function ask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = question.trim();
    if (!text) return;
    setLastQuestion(text);
    if (!supportAnswer(text, locale) && !message.trim()) {
      updateMessage(text);
    }
  }

  return <div className={s.copy}>
    {source === "munira" && <details className={s.guide}>
      <summary>{t.guideTitle}</summary>
      <form onSubmit={ask} className={s.guideResult}>
        <label className={s.field}>{t.askLabel}<input value={question} onChange={e => setQuestion(e.target.value)} required maxLength={240}/></label>
        <button type="submit" disabled={busy} className={s.button}>{t.ask}</button>
      </form>
      {lastQuestion && <div className={s.guideResult} role="status">
        {answer ? <><p>{answer.text}</p><a href={answer.href}>{answer.label}</a></>
          : <><p>{t.unknown}</p>{message !== lastQuestion && <button type="button" disabled={busy} className={s.button} onClick={() => updateMessage(lastQuestion)}>{t.useQuestion}</button>}</>}
      </div>}
    </details>}
    <form className={s.form} aria-label={t.formLabel} aria-busy={busy} onSubmit={submit}>
      <div className={s.grid}>
        <div className={s.field}>
          <label htmlFor={id + "-category"}>{t.category}</label>
          <select id={id + "-category"} value={category} onChange={e => setCategory(e.target.value)} required disabled={busy}>
            <option value="" disabled>{t.select}</option>
            {categories.map((kind, i) => <option key={kind} value={kind}>{t.categories[i]}</option>)}
          </select>
        </div>
        <label className={s.field}>{t.order}<input maxLength={64} dir="auto" value={order} onChange={e => setOrder(e.target.value)} disabled={busy} /></label>
        <label className={s.field}>{t.name}<input maxLength={100} autoComplete="name" dir="auto" value={name} onChange={e => setName(e.target.value)} disabled={busy} /></label>
        <div className={s.field}>
          <label htmlFor={id + "-method"}>{t.method}</label>
          <select id={id + "-method"} value={method} onChange={e => { setMethod(e.target.value === "phone" ? "phone" : "email"); setError(""); }} disabled={busy}>
            <option value="email">{t.email}</option><option value="phone">{t.phone}</option>
          </select>
        </div>
      </div>
      {method === "email"
        ? <label className={s.field}>{t.emailInput}<input type="email" dir="ltr" autoComplete="email" maxLength={254} value={email} onChange={e => setEmail(e.target.value)} required disabled={busy}/></label>
        : <label className={s.field}>{t.phoneInput}<input type="tel" dir="ltr" autoComplete="tel" maxLength={32} value={phone} onChange={e => setPhone(e.target.value)} required disabled={busy}/></label>}
      <label className={s.field}>{t.issue}
        <textarea dir="auto" required minLength={MIN} maxLength={MAX} rows={4} value={message}
          onChange={e => updateMessage(e.target.value)}
          aria-describedby={id + "-warning " + id + "-counter"} disabled={busy}/>
      </label>
      <p id={id + "-warning"} className={s.warning}>{t.warning}</p>
      <p id={id + "-counter"} className={s.counter}><bdi>{message.length} / {MAX}</bdi> · {t.limit}</p>
      <label className={s.consent}><input type="checkbox" required checked={confirm} onChange={e => setConfirm(e.target.checked)} disabled={busy}/><span>{t.consent} <a href={prefix + "/privacy"} target="_blank" rel="noopener noreferrer">{t.privacy}</a></span></label>
      {source === "munira" && transcript && <label className={s.consent}>
        <input type="checkbox" checked={acceptedTranscript === transcript} onChange={e => setAcceptedTranscript(e.target.checked ? transcript : "")} disabled={busy}/>{t.transcript}
      </label>}
      <div className={s.quiet} aria-hidden="true">
        <input name="website" ref={hp} aria-label="Website" autoComplete="off" tabIndex={-1} />
      </div>
      <button type="submit" className={s.button} disabled={busy}>{busy ? t.busy : t.submit}</button>
      {error && <div role="alert">
        <p className={s.error}>{error}</p>
        {(hasEmail || hasWhatsapp) && <p>{t.fallback} {hasEmail && <a href={`mailto:${encodeURIComponent(supportEmail ?? "").replace("%40", "@")}`}><bdi>{supportEmail}</bdi></a>}{hasEmail && hasWhatsapp && " · "}{hasWhatsapp && <a href={`https://wa.me/${whatsapp}`}>{t.whatsappLabel}</a>}</p>}
      </div>}
    </form>
  </div>;
}
