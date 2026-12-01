"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import s from "./auth.module.css";

const POSTER = "/images/bastah-heritage-premium-poster.webp";
const VIDEO = "/videos/bastah-heritage-readex-logo.mp4";
type Connection = EventTarget & { saveData?: boolean };

export default function AuthHeritageVideo() {
  const video = useRef<HTMLVideoElement>(null);
  const [desktop, setDesktop] = useState(false);
  const [autoAllowed, setAutoAllowed] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const userPaused = useRef(false);

  useEffect(() => {
    const viewport = window.matchMedia("(min-width: 901px)");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const connection = (navigator as Navigator & { connection?: Connection }).connection;
    const update = () => {
      setDesktop(viewport.matches);
      // Respect explicit preferences, not unreliable inferred bandwidth.
      setAutoAllowed(viewport.matches && !reduced.matches && !connection?.saveData);
    };
    update();
    viewport.addEventListener("change", update);
    reduced.addEventListener("change", update);
    connection?.addEventListener("change", update);
    return () => {
      viewport.removeEventListener("change", update);
      reduced.removeEventListener("change", update);
      connection?.removeEventListener("change", update);
    };
  }, []);

  useEffect(() => {
    const element = video.current;
    if (!element || !desktop) return;
    element.defaultMuted = true;
    element.muted = true;
    let active = true;
    const sync = () => {
      if (!autoAllowed || userPaused.current || document.hidden) {
        element.pause();
        return;
      }
      void element.play().catch((error: unknown) => {
        if (active && !(error instanceof DOMException && error.name === "AbortError")) setBlocked(true);
      });
    };
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => {
      active = false;
      document.removeEventListener("visibilitychange", sync);
      element.pause();
    };
  }, [desktop, autoAllowed]);

  const toggle = () => {
    const element = video.current;
    if (!element) return;
    if (!element.paused) {
      userPaused.current = true;
      element.pause();
      return;
    }
    userPaused.current = false;
    element.muted = true;
    setBlocked(false);
    if (element.error) {
      setFailed(false);
      element.load();
    }
    // Invoke play directly during the user's click, even if autoplay was denied.
    void element.play().catch(() => setBlocked(true));
  };

  return (
    <div className={s.asideMedia}>
      <Image src={POSTER} alt="" fill sizes="(max-width: 900px) 1px, (max-width: 1300px) 45vw, 560px" className={s.asideImg} />
      {desktop && (
        <>
          <video
            ref={video}
            src={VIDEO}
            poster={POSTER}
            className={`${s.authVideo} ${failed ? s.authVideoFailed : s.authVideoReady}`}
            autoPlay={autoAllowed}
            muted
            loop
            playsInline
            preload={autoAllowed ? "metadata" : "none"}
            disablePictureInPicture
            aria-hidden="true"
            tabIndex={-1}
            onPlaying={() => { setPlaying(true); setFailed(false); setBlocked(false); }}
            onPause={() => setPlaying(false)}
            onError={() => { setFailed(true); setPlaying(false); }}
          />
          <button type="button" className={s.videoToggle} onClick={toggle}>
            {playing ? "إيقاف الفيديو" : failed ? "إعادة المحاولة" : "تشغيل الفيديو"}
          </button>
          {(failed || blocked) && <span className={s.videoHint} role="status">
            {failed ? "تعذّر تحميل الفيديو" : "اضغط لتشغيل الفيديو"}
          </span>}
        </>
      )}
    </div>
  );
}
