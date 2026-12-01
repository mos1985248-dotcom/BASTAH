"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import s from "./auth.module.css";

const POSTER = "/images/bastah-heritage-premium-poster.webp";
const VIDEO = "/videos/bastah-heritage-readex-logo.mp4";
type Connection = EventTarget & { saveData?: boolean; effectiveType?: string; downlink?: number };

export default function AuthHeritageVideo() {
  const frame = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [eligible, setEligible] = useState(false);
  const [settled, setSettled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [paused, setPaused] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 901px)");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const connection = (navigator as Navigator & { connection?: Connection }).connection;
    const update = () => {
      const slow = ["slow-2g", "2g", "3g"].includes(connection?.effectiveType ?? "") ||
        (typeof connection?.downlink === "number" && connection.downlink > 0 && connection.downlink < 1.5);
      const allowed = desktop.matches && !reduced.matches && !connection?.saveData && !slow;
      setEligible(allowed);
      if (!allowed) setReady(false);
    };
    update();
    desktop.addEventListener("change", update);
    reduced.addEventListener("change", update);
    connection?.addEventListener("change", update);
    return () => {
      desktop.removeEventListener("change", update);
      reduced.removeEventListener("change", update);
      connection?.removeEventListener("change", update);
    };
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => setSettled(true), 1200);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!frame.current) return;
    if (!("IntersectionObserver" in window)) { setVisible(true); return; }
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(frame.current);
    return () => observer.disconnect();
  }, []);

  const enabled = eligible && settled && !failed;

  useEffect(() => {
    const element = video.current;
    if (!element || !enabled) return;
    element.defaultMuted = true;
    element.muted = true;
    let active = true;
    const syncPlayback = () => {
      if (visible && !paused && !document.hidden) {
        void element.play().catch((error: unknown) => {
          if (active && !(error instanceof DOMException && error.name === "AbortError")) {
            setReady(false);
            setFailed(true);
          }
        });
      } else element.pause();
    };
    syncPlayback();
    document.addEventListener("visibilitychange", syncPlayback);
    return () => {
      active = false;
      document.removeEventListener("visibilitychange", syncPlayback);
      element.pause();
    };
  }, [enabled, visible, paused]);

  return (
    <div ref={frame} className={s.asideMedia}>
      <Image src={POSTER} alt="" fill sizes="(max-width: 900px) 1px, (max-width: 1300px) 45vw, 560px" className={s.asideImg} />
      {enabled && (
        <>
          <video
            ref={video}
            src={VIDEO}
            className={`${s.authVideo} ${ready ? s.authVideoReady : ""}`}
            muted
            loop
            playsInline
            preload="metadata"
            disablePictureInPicture
            aria-hidden="true"
            tabIndex={-1}
            onPlaying={() => setReady(true)}
            onError={() => { setFailed(true); setReady(false); }}
          />
          {ready && <button type="button" className={s.videoToggle} onClick={() => setPaused((value) => !value)}>
            {paused ? "تشغيل الفيديو" : "إيقاف الفيديو"}
          </button>}
        </>
      )}
    </div>
  );
}
