"use client";

import { useEffect, useRef, useState } from "react";

const SEEN = "bastah.munira.welcome.v1";
const MUTE = "bastah.munira.welcome.muted";
const CHIME = "/audio/munira-welcome.mp3";
let shownInDocument = false;

function read(storage: "sessionStorage" | "localStorage", key: string) {
  try { return window[storage].getItem(key) === "1"; } catch { return false; }
}
function write(storage: "sessionStorage" | "localStorage", key: string, value: boolean) {
  try { window[storage].setItem(key, value ? "1" : "0"); } catch { /* In-memory fallback for this page. */ }
}

export function useMuniraWelcome(allowed: boolean) {
  const [visible, setVisible] = useState(false);
  const [muted, setMuted] = useState(false);
  const muteRef = useRef(false);
  const encountered = useRef(false);
  const dismissed = useRef(false);
  const audio = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (!allowed || shownInDocument || read("sessionStorage", SEEN) || dismissed.current) return;
    const timer = window.setTimeout(() => {
      if (shownInDocument || read("sessionStorage", SEEN) || dismissed.current) return;
      shownInDocument = true;
      write("sessionStorage", SEEN, true);
      muteRef.current = read("localStorage", MUTE);
      setMuted(muteRef.current);
      setVisible(true);
    }, 850);
    return () => window.clearTimeout(timer);
  }, [allowed]);

  useEffect(() => {
    if (!visible || !allowed || encountered.current || muteRef.current) return;
    function play(event: Event) {
      if (!event.isTrusted || document.visibilityState === "hidden") return;
      if (event instanceof KeyboardEvent && event.key !== "Enter" && event.key !== " ") return;
      const target = event.target;
      if (target instanceof Element && target.closest("[data-munira-quiet]")) return;
      if (dismissed.current || muteRef.current || encountered.current) return;
      encountered.current = true;
      audio.current = new Audio(CHIME);
      void audio.current.play().catch(() => { /* Visual welcome still works if audio is blocked. */ });
    }
    window.addEventListener("click", play, { capture: true });
    window.addEventListener("keydown", play, { capture: true });
    // Do not surprise someone with audio long after the greeting appeared.
    const quiet = window.setTimeout(() => { encountered.current = true; }, 12000);
    return () => {
      window.removeEventListener("click", play, true);
      window.removeEventListener("keydown", play, true);
      window.clearTimeout(quiet);
    };
  }, [visible, allowed]);

  useEffect(() => () => audio.current?.pause(), []);

  return {
    visible: visible && allowed,
    muted,
    dismiss() {
      dismissed.current = true;
      setVisible(false);
    },
    toggleMute() {
      muteRef.current = !muteRef.current;
      if (muteRef.current) audio.current?.pause();
      write("localStorage", MUTE, muteRef.current);
      setMuted(muteRef.current);
    },
  };
}
