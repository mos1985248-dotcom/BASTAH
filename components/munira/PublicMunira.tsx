"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { MessageCircle, SendHorizontal, RotateCcw, Headphones, Store, ArrowRight } from "lucide-react";
import { api, ApiError } from "@/lib/api-client";
import SupportForm, { supportCopy, type SupportResponse } from "@/components/support/SupportForm";
import { uiVars } from "@/components/ui/vars";
import s from "./public-munira.module.css";
import PublicMuniraLauncher from "./PublicMuniraLauncher";
import { publicMuniraCopy } from "./public-copy";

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
type Locale = keyof typeof publicMuniraCopy;
const prices = {
  ar: new Intl.NumberFormat("ar-SA", { style: "currency", currency: "SAR" }),
  en: new Intl.NumberFormat("en-SA", { style: "currency", currency: "SAR" }),
};
function requestError(error: unknown, locale: Locale) {
  if (locale === "ar") return error instanceof ApiError ? error.message : publicMuniraCopy.ar.error;
  if (!(error instanceof ApiError)) return publicMuniraCopy.en.error;
  if (error.status === 429) return "You’ve reached the message limit. Try again later or choose Support.";
  if (error.status === 400) return "Ask a shopping question between 2 and 800 characters.";
  return "Munira is temporarily unavailable. Please try again or choose Support.";
}

function Portrait({ size }: { size: number }) {
  return <Image className={s.portrait} src="/images/munira-avatar.png" alt="" width={size} height={size} />;
}

type Turn = { id: number; question: string; answer?: Answer; error?: string; mode: "ask" | "draft" };

function ReplyContent({ answer, draft, locale, onError }: { answer: Answer; draft: boolean; locale: Locale; onError: (message: string) => void }) {
  const copy = publicMuniraCopy[locale];
  return <div className={s.bubbleContent}>
    <p>{answer.text}</p>
    {!!answer.stores?.length && <ul className={s.results}>
      {answer.stores.map(store => <li key={store.href} className={s.result}>
        <a href={store.href}><strong>{store.name}</strong>{store.city ? ` · ${store.city}` : ""}</a>
        <ul className={s.products}>{store.products.map(product => <li key={product.href}>
          <a href={product.href}>{product.name}</a>
          <span>{prices[locale].format(product.price)}{product.available === false ? ` · ${copy.soldOut}` : ""}</span>
        </li>)}</ul>
      </li>)}
    </ul>}
    {answer.links.length > 0 && <div className={s.replyLinks}>{answer.links.map(({ href, label }) => <a key={href} href={href}>{label}</a>)}</div>}
    {draft && <button type="button" className={s.copy} onClick={async () => {
      try { await navigator.clipboard.writeText(answer.text); } catch { onError(copy.clipboard); }
    }}>{copy.copy}</button>}
  </div>;
}

export default function PublicMunira({ locale = "ar" }: { locale?: Locale }) {
  const copy = publicMuniraCopy[locale];
  const english = locale === "en";
  const pathname = usePathname();
  const home = pathname === "/" || pathname === "/en";
  const welcomeAllowed = home || /^\/(?:en\/)?(?:marketplace|store|products|offers|blog|story)(?:\/|$)/.test(pathname);
  const [open, setOpen] = useState(false);
  const [opened, setOpened] = useState(false);
  const [mode, setMode] = useState<Mode>("ask");
  const [previousProduct, setPreviousProduct] = useState<string>();
  const [previousTopic, setPreviousTopic] = useState<string>();
  const [context, setContext] = useState<Answer["context"]>();
  const [question, setQuestion] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [supportSeed, setSupportSeed] = useState("");
  const [supportReceipt, setSupportReceipt] = useState<SupportResponse | null>(null);
  const [supportKey, resetSupport] = useState(0);
  const [supportOpened, setSupportOpened] = useState(false);
  const [supportBusy, setSupportBusy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const nextId = useRef(0);
  const log = useRef<HTMLDivElement>(null);
  const composer = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (open && log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [open, turns, busy, mode]);

  function switchMode(next: Mode) {
    if (busy || supportBusy) return;
    setMode(next); setError("");
    if (next === "support" && !supportOpened) { setSupportOpened(true); setSupportSeed(question.trim() || turns.at(-1)?.question || ""); }
    if (next === "draft") composer.current?.focus();
  }

  function newChat() {
    if (busy || supportBusy) return;
    setTurns([]); setQuestion(""); setMode("ask"); setError("");
    setPreviousProduct(undefined); setPreviousTopic(undefined); setContext(undefined);
    setSupportOpened(false); setSupportSeed(""); setSupportReceipt(null); resetSupport(key => key + 1);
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
        message: text, mode: chatMode, locale: english ? "en" : undefined,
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
      setTurns(old => old.map(turn => turn.id === id ? { ...turn, error: requestError(err, locale) } : turn));
    } finally { setBusy(false); }
  }

  // Attach only a bounded excerpt that the visitor explicitly selected in the support form.
  const transcript = turns.filter(turn => turn.answer).slice(-4).map(({ question, answer }) =>
    `${english ? "Visitor" : "الزائر"}: ${question.slice(0, 400)}\n${copy.name}: ${answer!.text.slice(0, 450)}`,
  ).join("\n\n").slice(0, 4000);

  return <div style={uiVars}>
    <PublicMuniraLauncher copy={copy} locale={locale} travel={home} welcomeAllowed={welcomeAllowed} onOpen={() => { setOpened(true); setOpen(true); }} />
    {opened && <Modal open={open} label={copy.label} direction={english ? "ltr" : "rtl"} closeLabel={copy.close} onClose={() => { if (!supportBusy) setOpen(false); }} compactMobile chatLayout>
      <div className={s.chat} lang={locale} dir={english ? "ltr" : "rtl"}>
        <header className={s.profile}>
          <Portrait size={44}/>
          <div className={s.profileText}><h2>{copy.name}</h2><p>{copy.subtitle}</p></div>
          <button type="button" className={s.headerAction} disabled={busy || supportBusy} onClick={newChat} title={copy.reset} aria-label={copy.reset}><RotateCcw size={17} aria-hidden="true"/></button>
        </header>
        <div className={s.support} hidden={mode !== "support"}>
          <button type="button" className={s.back} disabled={supportBusy} onClick={() => switchMode("ask")}><ArrowRight size={16} aria-hidden="true"/>{copy.back}</button>
          <h3>{supportCopy[locale].title}</h3>
          {supportOpened && <SupportForm key={supportKey} locale={locale} source="munira"
            initialDescription={supportSeed} transcript={transcript} onBusyChange={setSupportBusy}
            onDescriptionChange={setSupportSeed} receipt={supportReceipt} onReceipt={setSupportReceipt} />}
        </div>
        {mode !== "support" && <>
          <div className={s.chatLog} ref={log} role="log" aria-label={copy.log} aria-live="polite">
            <div className={s.botRow}><Portrait size={30}/><div className={s.botBubble}><p>{copy.greeting}</p><p>{copy.introduction}</p></div></div>
            {!turns.length && <div className={s.suggestions} aria-label={copy.suggestions}>
              {copy.prompts.map(([label, question]) => <button key={label} type="button" disabled={busy} onClick={() => void send(question)}>{label}</button>)}
            </div>}
            {turns.map(turn => <div key={turn.id} className={s.turn}>
              <div className={s.userRow}><p className={s.userBubble} dir="auto">{turn.question}</p></div>
              {turn.answer ? <div className={s.botRow}><Portrait size={30}/><div className={s.botBubble}><ReplyContent answer={turn.answer} draft={turn.mode === "draft"} locale={locale} onError={setError}/></div></div>
                : turn.error ? <div className={s.botRow}><Portrait size={30}/><div className={s.botBubble}><p role="alert">{turn.error}</p>{turn.id === turns.at(-1)?.id && turn.mode === mode && <button type="button" disabled={busy} className={s.copy} onClick={() => void send(turn.question, turn.id)}>{copy.retry}</button>}</div></div>
                : <div className={s.botRow}><Portrait size={30}/><div className={s.typing} role="status" aria-label={copy.typing}><span/><span/><span/><span className={s.typingText}>{copy.typing}</span></div></div>}
            </div>)}
          </div>
          <div className={s.bottom}>
            <div className={s.quickActions} aria-label={copy.options}>
              <button type="button" disabled={busy} aria-pressed={mode === "ask"} onClick={() => switchMode("ask")}><MessageCircle size={15} aria-hidden="true"/>{copy.chat}</button>
              {!english && <button type="button" disabled={busy} aria-pressed={mode === "draft"} onClick={() => switchMode("draft")}><Store size={15} aria-hidden="true"/>{copy.draft}</button>}
              <button type="button" disabled={busy} onClick={() => switchMode("support")}><Headphones size={15} aria-hidden="true"/>{copy.support}</button>
            </div>
            <form className={s.composer} onSubmit={e => { e.preventDefault(); void send(question); }}>
              <textarea ref={composer} aria-label={copy.message} required minLength={2} maxLength={800} rows={1} value={question}
                onChange={e => setQuestion(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(question); } }}
                placeholder={mode === "draft" ? copy.draftPrompt : copy.prompt} />
              <button type="submit" className={s.sendIcon} aria-label={copy.send} disabled={busy || question.trim().length < 2}><SendHorizontal size={21} aria-hidden="true"/></button>
            </form>
            {error && <p role="alert" className={s.error}>{error}</p>}
          </div>
        </>}
      </div>
    </Modal>}
  </div>;
}
