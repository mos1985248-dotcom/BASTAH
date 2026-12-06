"use client";

// components/home/MuniraChat.tsx
// صورة توضيحية لمحادثة مع منيرة (مثال على كتابة وصف منتج). ليست بيانات حقيقية.
import { useEffect, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import { SendHorizontal } from "lucide-react";
import s from "./munira.module.css";

function Avatar({ size }: { size: number }) {
  return (
    <span className={s.avatar} style={{ width: size, height: size }}>
      <Image src="/images/munira-avatar.png" alt="" width={size} height={size} sizes={`${size}px`} className={s.avatarImg} />
    </span>
  );
}

const examples = {
  ar: {
    question: "أحتاج وصفًا لتمر سكري، كيلو",
    answer: "أحتاج بعض التفاصيل لأكتب وصفًا دقيقًا: من أين التمر؟ وكيف يُعبَّأ؟ وما الذي يميّزه عندك؟",
    caption: "مثال توضيحي",
    name: "منيرة",
    role: "مساعدة ذكية لبسطتك",
    input: "رسالتك إلى منيرة…",
  },
  en: {
    question: "I need a description for a kilo of Sukkari dates.",
    answer: "I need a few details to write an accurate description: Where are the dates from? How are they packed? What makes yours distinctive?",
    caption: "Illustrative example",
    name: "Munira",
    role: "Your stall’s AI assistant",
    input: "Your message to Munira…",
  },
};

export default function MuniraChat({ locale = "ar" }: { locale?: "ar" | "en" }) {
  const example = examples[locale];
  const replyWords = example.answer.split(" ");
  const body = useRef<HTMLDivElement>(null);
  const [play, setPlay] = useState(false);

  useEffect(() => {
    if (!body.current || !window.IntersectionObserver ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      setPlay(true);
    }, { threshold: 0.35 });
    observer.observe(body.current);
    return () => observer.disconnect();
  }, []);

  return (
    <figure className={s.figure}>
      <div
        className={s.chat}
        role="img"
        aria-label={`${example.caption}: ${example.question} ${example.answer}`}
      >
        <div className={s.chatHead} aria-hidden="true">
          <Avatar size={44} />
          <div>
            <p className={s.chatName}>{example.name}</p>
            <p className={s.chatRole}>{example.role}</p>
          </div>
        </div>

        <div ref={body} className={s.chatBody} data-conversation-play={play ? "true" : undefined} aria-hidden="true">
          <p className={`${s.bubble} ${s.bubbleUser}`}>{example.question}</p>

          <div className={s.replyRow}>
            <Avatar size={28} />
            <p className={`${s.bubble} ${s.bubbleBot}`}>
              {replyWords.map((word, index) => (
                <span key={index} className={s.replyWord} style={{ "--reply-delay": `${220 + index * 62}ms` } as CSSProperties}>
                  {word}{index < replyWords.length - 1 ? " " : ""}
                </span>
              ))}
            </p>
          </div>
        </div>

        <div className={s.chatInput} aria-hidden="true">
          <span>{example.input}</span>
          <span className={s.send}>
            <SendHorizontal size={18} strokeWidth={1.9} />
          </span>
        </div>
      </div>
      <figcaption className={s.caption}>{example.caption}</figcaption>
    </figure>
  );
}
