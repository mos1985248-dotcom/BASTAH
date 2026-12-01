"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import s from "./hero.module.css";

const POSTER = "/images/bastah-heritage-premium-poster.webp";
const VIDEO = "/videos/bastah-heritage-readex-logo.mp4";
type Connection = EventTarget & { saveData?: boolean; effectiveType?: string; downlink?: number };

export default function HeroVisual() {
  const visualRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [motionAllowed, setMotionAllowed] = useState(false);
  const [pageSettled, setPageSettled] = useState(false);
  const [inView, setInView] = useState(false);
  const [hasEntered, setHasEntered] = useState(false);
  const [videoReady, setVideoReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const enableVideo = motionAllowed && pageSettled && hasEntered && !failed;

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const connection = (navigator as Navigator & { connection?: Connection }).connection;
    // Network Information is only an estimate and can be stale on desktop.
    // Explicit user preferences still suppress automatic playback.
    const update = () => {
      const slow = ["slow-2g", "2g", "3g"].includes(connection?.effectiveType ?? "") ||
        (typeof connection?.downlink === "number" && connection.downlink > 0 && connection.downlink < 1.5);
      setMotionAllowed(!reducedMotion.matches && !connection?.saveData && !slow);
    };
    update();
    reducedMotion.addEventListener("change", update);
    connection?.addEventListener("change", update);
    return () => {
      reducedMotion.removeEventListener("change", update);
      connection?.removeEventListener("change", update);
    };
  }, []);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const fallback = setTimeout(() => setPageSettled(true), 3500);
    const settle = () => { timer = setTimeout(() => setPageSettled(true), 1200); };
    if (document.readyState === "complete") settle();
    else window.addEventListener("load", settle, { once: true });
    return () => {
      clearTimeout(fallback);
      window.removeEventListener("load", settle);
      if (timer !== undefined) clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    if (!visualRef.current) return;
    if (!("IntersectionObserver" in window)) { setInView(true); setHasEntered(true); return; }
    const observer = new IntersectionObserver(([entry]) => { setInView(entry.isIntersecting); if (entry.isIntersecting) setHasEntered(true); });
    observer.observe(visualRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !enableVideo) return;
    video.defaultMuted = true;
    video.muted = true;
    const syncPlayback = () => {
      if (inView && !document.hidden) {
        void video.play().catch(() => { /* Keep the poster if the browser blocks autoplay. */ });
      } else video.pause();
    };
    syncPlayback();
    document.addEventListener("visibilitychange", syncPlayback);
    return () => {
      document.removeEventListener("visibilitychange", syncPlayback);
      video.pause();
    };
  }, [enableVideo, inView]);

  return (
    <div ref={visualRef} className={s.visual}>
      <Image
        src={POSTER}
        alt="ممر تراثي سعودي تضيئه الفوانيس"
        fill
        priority
        sizes="(max-width: 767px) calc(100vw - 26px), (max-width: 1200px) 48vw, 600px"
        className={s.image}
      />
      {enableVideo && <video
        ref={videoRef}
        src={VIDEO}
        className={`${s.video} ${videoReady ? s.videoReady : ""}`}
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        disablePictureInPicture
        aria-hidden="true"
        tabIndex={-1}
        onPlaying={() => setVideoReady(true)}
        onError={() => { setFailed(true); setVideoReady(false); }}
      />}

    </div>
  );
}
