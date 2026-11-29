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
  const [imageReady, setImageReady] = useState(false);
  const [motionAllowed, setMotionAllowed] = useState(false);
  const [pageSettled, setPageSettled] = useState(false);
  const [inView, setInView] = useState(false);
  const [videoReady, setVideoReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const enableVideo = imageReady && motionAllowed && pageSettled && inView && !failed;

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const connection = (navigator as Navigator & { connection?: Connection }).connection;
    const update = () => {
      const slow = !!connection && (["slow-2g", "2g", "3g"].includes(connection.effectiveType ?? "") ||
        (typeof connection.downlink === "number" && connection.downlink < 1.5));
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

  // The poster is the initial visual. Defer optional video until the page has
  // loaded and the hero is on screen, so it does not compete with first paint.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const settle = () => { timer = setTimeout(() => setPageSettled(true), 1200); };
    if (document.readyState === "complete") settle();
    else window.addEventListener("load", settle, { once: true });
    return () => {
      window.removeEventListener("load", settle);
      if (timer !== undefined) clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    if (!visualRef.current || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setInView(true);
        observer.disconnect();
      }
    });
    observer.observe(visualRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !enableVideo) return;
    let visible = false;
    const syncPlayback = () => {
      if (visible && !document.hidden) {
        void video.play().catch(() => {
          // A blocked autoplay leaves the still image visible.
        });
      } else video.pause();
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      syncPlayback();
    });
    observer.observe(video);
    document.addEventListener("visibilitychange", syncPlayback);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", syncPlayback);
      video.pause();
    };
  }, [enableVideo]);

  return (
    <div ref={visualRef} className={s.visual}>
      <Image
        src={POSTER}
        alt="ممر تراثي سعودي تضيئه الفوانيس"
        fill
        priority
        sizes="(max-width: 767px) 100vw, 50vw"
        className={s.image}
        onLoad={() => setImageReady(true)}
      />
      <video
        ref={videoRef}
        src={enableVideo ? VIDEO : undefined}
        poster={POSTER}
        className={`${s.video} ${enableVideo && videoReady ? s.videoReady : ""}`}
        autoPlay={enableVideo}
        muted
        loop
        playsInline
        preload="none"
        disablePictureInPicture
        aria-hidden="true"
        tabIndex={-1}
        onPlaying={() => setVideoReady(true)}
        onError={() => setFailed(true)}
      />
    </div>
  );
}
