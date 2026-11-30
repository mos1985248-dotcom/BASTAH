"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Play, Pause } from "lucide-react";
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
  const [playing, setPlaying] = useState(false);
  const [pausedByUser, setPausedByUser] = useState(false);
  const [manual, setManual] = useState(false);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const enableVideo = (manual || (motionAllowed && pageSettled && hasEntered)) && !failed;

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const connection = (navigator as Navigator & { connection?: Connection }).connection;
    // Network Information is only an estimate and can be stale on desktop.
    // Explicit user preferences still suppress automatic playback.
    const update = () => setMotionAllowed(!reducedMotion.matches && !connection?.saveData);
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
      if (inView && !document.hidden && !pausedByUser) {
        void video.play().catch(() => { setPlaying(false); });
      } else video.pause();
    };
    syncPlayback();
    document.addEventListener("visibilitychange", syncPlayback);
    return () => {
      document.removeEventListener("visibilitychange", syncPlayback);
      video.pause();
    };
  }, [enableVideo, inView, pausedByUser, retry]);

  function togglePlayback() {
    const video = videoRef.current;
    if (playing && video) {
      setPausedByUser(true);
      video.pause();
      return;
    }
    setPausedByUser(false);
    setManual(true);
    if (failed) { setFailed(false); setVideoReady(false); setRetry(n => n + 1); }
    if (video) {
      video.muted = true;
      void video.play().catch(() => setPlaying(false));
    }
  }

  return (
    <div ref={visualRef} className={s.visual}>
      <Image
        src={POSTER}
        alt="ممر تراثي سعودي تضيئه الفوانيس"
        fill
        priority
        sizes="(max-width: 767px) 100vw, 50vw"
        className={s.image}
      />
      {enableVideo && <video
        key={retry}
        ref={videoRef}
        src={VIDEO}
        className={`${s.video} ${videoReady ? s.videoReady : ""}`}
        muted
        loop
        playsInline
        preload="metadata"
        disablePictureInPicture
        aria-hidden="true"
        tabIndex={-1}
        onPlaying={() => { setVideoReady(true); setPlaying(true); }}
        onPause={() => setPlaying(false)}
        onError={() => { setFailed(true); setVideoReady(false); setPlaying(false); }}
      />}
      {pageSettled && <button type="button" className={s.videoControl} onClick={togglePlayback}
        aria-label={playing ? "إيقاف فيديو بسطة مارت مؤقتًا" : "تشغيل فيديو بسطة مارت"}>
        {playing ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
        {playing ? "إيقاف مؤقت" : "تشغيل الفيديو"}
      </button>}
    </div>
  );
}
