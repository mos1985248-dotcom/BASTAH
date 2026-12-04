// components/layout/SearchBar.tsx
"use client";
import { Search } from "lucide-react";
import { uiVars } from "@/components/ui/vars";
import s from "./navctl.module.css";

export default function SearchBar({
  value,
  onChange,
  onSubmit,
  placeholder = "ابحث عن منتج، بسطة أو تصنيف...",
  variant = "light",
  showLeadingIcon = true,
  english = false,
}: {
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  placeholder?: string;
  variant?: "light" | "onDark";
  showLeadingIcon?: boolean;
  english?: boolean;
}) {
  return (
    <div className={`${s.searchBox} ${variant === "onDark" ? s.searchDark : ""}`} style={uiVars}>
      {showLeadingIcon && <Search size={18} strokeWidth={1.9} className={s.searchIcon} aria-hidden="true" />}
      <input
        value={value}
        maxLength={english ? 100 : undefined}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            onSubmit();
          }
        }}
        placeholder={placeholder}
        aria-label={english ? "Search the souk" : "البحث"}
        className={s.searchInput}
      />
      <button type="button" onClick={onSubmit} aria-label={english ? "Search" : "بحث"} className={s.searchBtn}>
        <Search size={18} strokeWidth={2.1} />
      </button>
    </div>
  );
}
