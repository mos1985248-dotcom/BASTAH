// components/munira/MessageList.tsx
"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { AlertTriangle, Calculator, Megaphone, PackagePlus, PenLine } from "lucide-react";
import { t } from "@/theme";
import { MessageBubble } from "./MessageBubble";
import { TypingIndicator } from "./TypingIndicator";
import type { Message } from "@/hooks/useMuniraChat";

import { ui } from "@/components/ui/css-vars";
import styles from "./merchant-suggestions.module.css";

const SUGGESTIONS = [
  { Icon: PackagePlus, label: "إضافة منتج", prompt: "كيف أضيف منتج جديد لبسطتي؟ اشرحي لي الخطوات من لوحة التاجر." },
  { Icon: PenLine, label: "كتابة وصف", prompt: "ساعديني أكتب وصف يشوّق الزبون لمنتجي. اسأليني عن اسمه وش يميّزه." },
  { Icon: Calculator, label: "تسعير منتج", prompt: "ساعديني أسعّر منتجي. اسأليني عن تكلفة الخامات والتغليف ووقت شغلي قبل اقتراح السعر." },
  { Icon: Megaphone, label: "تسويق بسطتي", prompt: "ساعديني بأفكار بسيطة أسوّق فيها بسطتي. اسأليني وش أبيع ومين زبايني." },
];

interface Props {
  messages: Message[];
  streaming: boolean;
  error: string | null;
  onSuggestion: (text: string) => void;
  onRetry: () => void;
}

export function MessageList({ messages, streaming, error, onSuggestion, onRetry }: Props) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (messages.length === 0) return;
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streaming]);

  const isEmpty = messages.length === 0;
  const lastIsUser = messages[messages.length - 1]?.role === "user";

  return (
    <div style={{ flex: 1, overflowY: "auto", padding: "20px 16px", direction: "rtl" }}>
      {isEmpty && (
        <div className={styles.empty}>
          <p className={styles.intro}>وش نشتغل عليه في بسطتك اليوم؟</p>
          <div className={styles.grid} role="group" aria-label="مقترحات للتاجر">
            {SUGGESTIONS.map(({ Icon, label, prompt }) => (
              <button
                type="button"
                key={label}
                onClick={() => onSuggestion(prompt)}
                className={styles.card}
              >
                <Icon size={18} strokeWidth={1.65} aria-hidden="true" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {messages.map((msg) => (
        <MessageBubble key={msg.id} message={msg} />
      ))}

      {streaming && lastIsUser && (
        <div style={{ display: "flex", gap: t.spacing["3"], alignItems: "flex-end", marginBottom: 16, padding: "0 4px" }}>
          <div style={{ position: "relative", width: 34, height: 34, borderRadius: "50%", overflow: "hidden", border: `1px solid ${ui.gold}`, flexShrink: 0 }}>
            <Image src="/images/munira-avatar.png" alt="منيرة" fill sizes="32px" style={{ objectFit: "cover" }} />
          </div>
          <div style={{ padding: "12px 16px", borderRadius: "18px 18px 18px 4px", background: ui.card, border: `1px solid ${ui.border}`, boxShadow: t.shadows.sm }}>
            <TypingIndicator />
          </div>
        </div>
      )}

      {error && (
        <div style={{ background: ui.dangerBg, borderRadius: t.radius.lg, padding: "12px 16px", margin: "8px 0 16px", display: "flex", justifyContent: "space-between", alignItems: "center", border: `1px solid ${ui.danger}` }}>
          <span style={{ display: "flex", alignItems: "center", gap: 8, fontSize: t.typography.fontSize.xs, color: ui.danger, fontWeight: t.typography.fontWeight.medium }}>
            <AlertTriangle size={15} strokeWidth={1.8} />
            {error}
          </span>
          <button
            onClick={onRetry}
            className="basita-btn-interactive"
            style={{ padding: "6px 14px", background: ui.danger, color: ui.white, border: "none", borderRadius: t.radius.full, fontSize: t.typography.fontSize.xs, fontWeight: t.typography.fontWeight.medium, cursor: "pointer" }}
          >
            إعادة المحاولة
          </button>
        </div>
      )}

      <div ref={bottomRef} />
    </div>
  );
}
