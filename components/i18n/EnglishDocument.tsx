"use client";
import { useEffect } from "react";
export default function EnglishDocument() {
  useEffect(() => {
    const root = document.documentElement;
    const previous = { lang: root.lang, dir: root.dir };
    root.lang = "en"; root.dir = "ltr";
    return () => { root.lang = previous.lang; root.dir = previous.dir; };
  }, []);
  return null;
}
