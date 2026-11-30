"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { MessageCircle, SendHorizontal, RotateCcw, Headphones, Store, ArrowRight } from "lucide-react";
import { api, ApiError } from "@/lib/api-client";
import { useCurrentUser } from "@/app/providers";
import { uiVars } from "@/components/ui/vars";
import s from "./public-munira.module.css";

const Modal = dynamic(() => import("@/components/ui/BastahModal"), { ssr: false });
type Mode = "ask" | "draft" | "support";
type Answer = {
  text: string;
  links: { href: string; label: string }[];
  searchProduct?: string;
  previousTopic?: string;
  context?: { topic: "plans"; plan?: "FREE" | "STARTER" | "GROWTH" | "PRO" };
  stores?: { name: string; city: string | null; href: string; products: { name: string; price: number; href: string; available: boolean | null }[] }[];
};
const prices = new Intl.NumberFormat("ar-SA", { style: "currency", currency: "SAR" });

function Portrait({ size }: { size: number }) {
  return <Image className={s.portrait} src="/images/munira-avatar.png" alt="" width={size} height={size} />;
}

type Turn = { id: number; question: string; answer?: Answer; error?: string; mode: "ask" | "draft" };

function ReplyContent({ answer, draft, onError }: { answer: Answer; draft: boolean; onError: (message: string) => void }) {
  return <div className={s.bubbleContent}>
    <p>{answer.text}</p>
    {!!answer.stores?.length && <ul className={s.results}>
      {answer.stores.map(store => <li key={store.href} className={s.result}>
        <a href={store.href}><strong>{store.name}</strong>{store.city ? ` · ${store.city}` : ""}</a>
        <ul className={s.products}>{store.products.map(product => <li key={product.href}>
          <a href={product.href}>{product.name}</a>
          <span>{prices.format(product.price)}{product.available === false ? " · نفدت الكمية" : ""}</span>
        </li>)}</ul>
      </li>)}
    </ul>}
    {answer.links.length > 0 && <div className={s.replyLinks}>{answer.links.map(({ href, label }) => <a key={href} href={href}>{label}</a>)}</div>}
    {draft && <button type="button" className={s.copy} onClick={async () => {
      try { await navigator.clipboard.writeText(answer.text); } catch { onError("تعذّر النسخ تلقائيًا. يمكنك تحديد النص ونسخه."); }
    }}>نسخ المسودة</button>}
  </div>;
}

export default function PublicMunira() {
  const { user } = useCurrentUser();
  const [open, setOpen] = useState(false);
  const [opened, setOpened] = useState(false);
  const [mode, setMode] = useState<Mode>("ask");
  const [previousProduct, setPreviousProduct] = useState<string>();
  const [previousTopic, setPreviousTopic] = useState<string>();
  const [context, setContext] = useState<Answer["context"]>();
  const [question, setQuestion] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [email, setEmail] = useState("");
  const [issue, setIssue] = useState("");
  const [consent, setConsent] = useState(false);
  const [ticket, setTicket] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const nextId = useRef(0);
  const log = useRef<HTMLDivElement>(null);
  const composer = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (open && log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [open, turns, busy, mode]);

  function switchMode(next: Mode) {
    if (busy) return;
    setMode(next); setError("");
    if (next === "support" && !issue) setIssue(turns.at(-1)?.question ?? question);
    if (next === "draft") composer.current?.focus();
  }

  function newChat() {
    if (busy) return;
    setTurns([]); setQuestion(""); setMode("ask"); setError("");
    setPreviousProduct(undefined); setPreviousTopic(undefined); setContext(undefined);
    setIssue(""); setEmail(""); setConsent(false); setTicket("");
  }

  async function send(message: string, retryId?: number) {
    const text = message.trim();
    if (busy || text.length < 2 || text.length > 800 || mode === "support") return;
    const chatMode = mode;
    const id = retryId ?? ++nextId.current;
    setBusy(true); setError(""); setQuestion("");
    setTurns(old => retryId === undefined
      ? [...old, { id, question: text, mode: chatMode }].slice(-30)
      : old.map(turn => turn.id === id ? { ...turn, error: undefined } : turn));
    try {
      const result = await api.post<Answer>("/api/public/munira", {
        message: text, mode: chatMode,
        previousProduct: chatMode === "ask" ? previousProduct : undefined,
        context: chatMode === "ask" ? context : undefined,
        previousTopic: chatMode === "ask" ? previousTopic : undefined,
        history: chatMode === "ask" ? turns.filter(turn => turn.mode === "ask" && turn.answer && turn.id !== id).slice(-3).map(turn => turn.question.slice(0, 400)) : undefined,
      });
      if (chatMode === "ask") {
        setPreviousProduct(result.searchProduct); setContext(result.context); setPreviousTopic(result.previousTopic);
      }
      setTurns(old => old.map(turn => turn.id === id ? { ...turn, answer: result } : turn));
    } catch (err) {
      setTurns(old => old.map(turn => turn.id === id ? { ...turn, error: err instanceof ApiError ? err.message : "تعذّر الاتصال. حاول مرة أخرى." } : turn));
    } finally { setBusy(false); }
  }

  async function submitSupport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true); setError("");
    try {
      const result = await api.post<{ticketNumber: string}>("/api/public/munira/tickets", {
        email: user ? undefined : email.trim(), message: issue, confirm: consent,
      });
      setTicket(result.ticketNumber); setConsent(false); setIssue("");
    } catch (err) { setError(err instanceof ApiError ? err.message : "تعذّر الاتصال. حاول مرة أخرى."); }
    finally { setBusy(false); }
  }

  return <div style={uiVars}>
    <button id="public-munira-launch" type="button" className={s.launch} aria-haspopup="dialog" onClick={() => { setOpened(true); setOpen(true); }}>
      <MessageCircle size={21} aria-hidden="true"/>اسأل منيرة
    </button>
    {opened && <Modal open={open} label="اسأل منيرة" onClose={() => setOpen(false)} compactMobile chatLayout>
      <div className={s.chat}>
        <header className={s.profile}>
          <Portrait size={44}/>
          <div className={s.profileText}><h2>منيرة</h2><p>مساعدة بسطة مارت</p></div>
          <button type="button" className={s.headerAction} disabled={busy} onClick={newChat} title="محادثة جديدة" aria-label="محادثة جديدة"><RotateCcw size={17} aria-hidden="true"/></button>
        </header>
        {mode === "support" ? <div className={s.support}>
          <button type="button" className={s.back} disabled={busy} onClick={() => switchMode("ask")}><ArrowRight size={16}/>العودة للمحادثة</button>
          <h3>تواصل مع فريق الدعم</h3>
          {ticket ? <p className={s.answer} role="status">أُرسلت التذكرة إلى فريق الدعم. رقمها <bdi>{ticket}</bdi>.</p> :
          <form className={s.form} onSubmit={submitSupport}>
            {!user && <label>البريد الإلكتروني للرد<input type="email" autoComplete="email" required maxLength={254} value={email} onChange={e => setEmail(e.target.value)}/></label>}
            <label>وصف المشكلة<textarea required minLength={10} maxLength={1800} rows={3} value={issue} onChange={e => setIssue(e.target.value)}/></label>
            <label className={s.confirm}><input type="checkbox" required checked={consent} onChange={e => setConsent(e.target.checked)}/>أوافق على إرسال هذه البيانات إلى فريق الدعم.</label>
            <button type="submit" className={s.send} disabled={busy}>{busy ? "جارٍ الإرسال…" : "إرسال التذكرة"}</button>
          </form>}
          {error && <p role="alert" className={s.error}>{error}</p>}
        </div> : <>
          <div className={s.chatLog} ref={log} role="log" aria-label="المحادثة مع منيرة" aria-live="polite">
            <div className={s.botRow}><Portrait size={30}/><div className={s.botBubble}><p>حياك الله! معك منيرة، كيف أخدمك اليوم؟</p><p>اكتب لي وش بخاطرك.</p></div></div>
            {!turns.length && <div className={s.suggestions} aria-label="اقتراحات">
              <button type="button" disabled={busy} onClick={() => void send("ما هي بسطة مارت؟")}>ما هي بسطة مارت؟</button>
              <button type="button" disabled={busy} onClick={() => void send("كيف أفتح بسطتي؟")}>كيف أفتح بسطتي؟</button>
              <button type="button" disabled={busy} onClick={() => void send("ما الباقات المتاحة؟")}>الباقات والأسعار</button>
            </div>}
            {turns.map(turn => <div key={turn.id} className={s.turn}>
              <div className={s.userRow}><p className={s.userBubble} dir="auto">{turn.question}</p></div>
              {turn.answer ? <div className={s.botRow}><Portrait size={30}/><div className={s.botBubble}><ReplyContent answer={turn.answer} draft={turn.mode === "draft"} onError={setError}/></div></div>
                : turn.error ? <div className={s.botRow}><Portrait size={30}/><div className={s.botBubble}><p role="alert">{turn.error}</p>{turn.id === turns.at(-1)?.id && turn.mode === mode && <button type="button" disabled={busy} className={s.copy} onClick={() => void send(turn.question, turn.id)}>إعادة المحاولة</button>}</div></div>
                : <div className={s.botRow}><Portrait size={30}/><div className={s.typing} role="status" aria-label="منيرة تكتب"><span/><span/><span/><span className={s.typingText}>منيرة تكتب…</span></div></div>}
            </div>)}
          </div>
          <div className={s.bottom}>
            <div className={s.quickActions} aria-label="خيارات المساعدة">
              <button type="button" disabled={busy} aria-pressed={mode === "ask"} onClick={() => switchMode("ask")}><MessageCircle size={15}/>دردشة</button>
              <button type="button" disabled={busy} aria-pressed={mode === "draft"} onClick={() => switchMode("draft")}><Store size={15}/>ساعديني أفتح بسطتي</button>
              <button type="button" disabled={busy} onClick={() => switchMode("support")}><Headphones size={15}/>الدعم</button>
            </div>
            <form className={s.composer} onSubmit={e => { e.preventDefault(); void send(question); }}>
              <textarea ref={composer} aria-label="رسالتك إلى منيرة" required minLength={2} maxLength={800} rows={1} value={question}
                onChange={e => setQuestion(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(question); } }}
                placeholder={mode === "draft" ? "اسم بسطتك، وش تبيع، وإيش يميزها؟" : "اكتب رسالتك لمنيرة…"} />
              <button type="submit" className={s.sendIcon} aria-label="إرسال الرسالة" disabled={busy || question.trim().length < 2}><SendHorizontal size={21} aria-hidden="true"/></button>
            </form>
            {error && <p role="alert" className={s.error}>{error}</p>}
          </div>
        </>}
      </div>
    </Modal>}
  </div>;
}
