// components/store/StoreHeroActions.tsx
"use client";
import { useState } from "react";
import { Check, Heart, MessageCircle, Share2 } from "lucide-react";
import { displayStoreName } from "@/lib/i18n/store-name-en";
import { shareContent } from "@/lib/share";
import type { StoreDetail } from "./types";
import s from "./hero.module.css";

export default function StoreHeroActions({
  store,
  english = false,
  following,
  busy,
  onToggleFollow,
}: {
  store: StoreDetail;
  english?: boolean;
  following: boolean;
  busy: boolean;
  onToggleFollow: () => void;
}) {
  const [shared, setShared] = useState(false);

  const handleShare = async () => {
    const result = await shareContent({ title: english ? displayStoreName(store) : store.nameAr, text: store.shortDesc ?? (english ? displayStoreName(store) : store.nameAr) });
    if (result === "copied") {
      setShared(true);
      setTimeout(() => setShared(false), 2000);
    }
  };

  return (
    <div className={s.actions}>
      <a href="#products" className={`${s.btn} ${s.btnGold}`}>
        {english ? "Browse products" : "تجوّل في البسطة"}
      </a>
      <button
        type="button"
        className={`${s.btn} ${following ? s.btnOn : ""}`}
        onClick={onToggleFollow}
        disabled={busy}
        aria-pressed={following}
      >
        <Heart size={16} strokeWidth={1.9} fill={following ? "currentColor" : "none"} aria-hidden="true" />
        {english ? (following ? "Following" : "Follow this stall") : following ? "تتابع البسطة" : "تابع البسطة"}
      </button>
      <button type="button" className={s.btn} onClick={handleShare}>
        {shared ? <Check size={16} strokeWidth={2} aria-hidden="true" /> : <Share2 size={16} strokeWidth={1.9} aria-hidden="true" />}
        {english ? (shared ? "Link copied" : "Share stall") : shared ? "تم نسخ الرابط" : "شارك البسطة"}
      </button>
      {store.whatsapp && (
        <a
          href={`https://wa.me/${store.whatsapp.replace("+", "")}`}
          target="_blank"
          rel="noopener noreferrer"
          className={s.btn}
        >
          <MessageCircle size={16} strokeWidth={1.9} aria-hidden="true" />
          {english ? "WhatsApp" : "واتساب"}
        </a>
      )}
    </div>
  );
}
