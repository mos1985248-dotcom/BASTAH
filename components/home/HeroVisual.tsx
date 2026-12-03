"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Pause, Play } from "lucide-react";
import s from "./hero.module.css";

const FILES = {
  ar: { poster: "/images/bastah-heritage-premium-poster.webp", video: "/videos/bastah-heritage-readex-logo.mp4", compatibleVideo: "/videos/bastah-heritage-ar.webm", alt: "ممر تراثي سعودي تضيئه الفوانيس", play: "شغّل فيديو السوق", pause: "أوقف فيديو السوق مؤقتًا" },
  en: { poster: "/images/bastah-heritage-en-poster.webp", video: "/videos/bastah-heritage-en.mp4", compatibleVideo: "/videos/bastah-heritage-en.webm", alt: "Lanterns in a traditional Saudi souk", play: "Play the souk film", pause: "Pause the souk film" },
};
type Connection = EventTarget & { saveData?: boolean };

export default function HeroVisual({ english = false, className = "" }: { english?: boolean; className?: string } = {}) {
  const media = FILES[english ? "en" : "ar"];
  const visualRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const stallTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [motionAllowed, setMotionAllowed] = useState(false);
  const [readyToLoad, setReadyToLoad] = useState(false);
  const [inView, setInView] = useState(false);
  const [videoReady, setVideoReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [intent, setIntent] = useState<"auto" | "play" | "pause">("auto");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const connection = (navigator as Navigator & { connection?: Connection }).connection;
    const update = () => {
      // An estimated network speed can be wrong. Autoplay unless the visitor
      // explicitly reduced motion or enabled data saving.
      setMotionAllowed(!reducedMotion.matches && !connection?.saveData);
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
    let settled: ReturnType<typeof setTimeout> | undefined;
    const afterLoad = () => { settled = setTimeout(() => setReadyToLoad(true), 350); };
    const fallback = setTimeout(() => setReadyToLoad(true), 1600);
    if (document.readyState === "complete") afterLoad();
    else window.addEventListener("load", afterLoad, { once: true });
    return () => {
      clearTimeout(fallback);
      clearTimeout(settled);
      clearTimeout(stallTimer.current);
      window.removeEventListener("load", afterLoad);
    };
  }, []);

  useEffect(() => {
    if (!visualRef.current) return;
    if (!("IntersectionObserver" in window)) { setInView(true); return; }
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting));
    observer.observe(visualRef.current);
    return () => observer.disconnect();
  }, []);

  const play = useCallback((video: HTMLVideoElement, retry = false) => {
    video.defaultMuted = true;
    video.muted = true;
    if (!video.getAttribute("src") || retry) {
      const canPlayH264 = video.canPlayType('video/mp4; codecs="avc1.64001f"');
      video.src = !canPlayH264 && video.canPlayType('video/webm; codecs="vp9"') ? media.compatibleVideo : media.video;
    }
    void video.play().catch(() => {
      if (video.paused) setPlaying(false);
      // The poster and manual control stay available if autoplay is rejected.
    });
  }, [media.video, media.compatibleVideo]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const syncPlayback = () => {
      if (inView && !document.hidden && !failed && (intent === "play" || (intent === "auto" && motionAllowed && readyToLoad))) {
        if (video.paused) play(video);
      } else video.pause();
    };
    syncPlayback();
    document.addEventListener("visibilitychange", syncPlayback);
    return () => document.removeEventListener("visibilitychange", syncPlayback);
  }, [inView, intent, motionAllowed, readyToLoad, failed, play]);

  function togglePlayback() {
    const video = videoRef.current;
    if (!video) return;
    if (!video.paused) {
      setIntent("pause");
      clearTimeout(stallTimer.current);
      video.pause();
    } else {
      setIntent("play");
      setFailed(false);
      play(video, failed);
    }
  }

  return (
    <div ref={visualRef} className={`${s.visual} ${english ? s.visualEnglish : ""} ${className}`}>
      <Image
        src={media.poster}
        alt={media.alt}
        fill
        priority
        sizes={english ? "(max-width: 700px) min(440px, 86vw), (max-width: 1700px) 47vw, 730px" : "(max-width: 767px) calc(100vw - 26px), (max-width: 1200px) 48vw, 600px"}
        className={s.image}
      />
      <video
        ref={videoRef}
        className={`${s.video} ${videoReady ? s.videoReady : ""}`}
        muted
        loop
        playsInline
        preload="none"
        disablePictureInPicture
        aria-hidden="true"
        tabIndex={-1}
        onPlaying={() => {
          clearTimeout(stallTimer.current);
          setPlaying(true);
          setVideoReady(true);
        }}
        onPause={() => { clearTimeout(stallTimer.current); setPlaying(false); }}
        onWaiting={() => {
          clearTimeout(stallTimer.current);
          stallTimer.current = setTimeout(() => setVideoReady(false), 650);
        }}
        onError={(event) => {
          clearTimeout(stallTimer.current);
          setPlaying(false);
          setVideoReady(false);
          const video = event.currentTarget;
          if (video.getAttribute("src") === media.video && video.canPlayType('video/webm; codecs="vp9"')) {
            video.src = media.compatibleVideo;
            if (inView && intent !== "pause" && !document.hidden) play(video);
          } else setFailed(true);
        }}
      />
      <button className={s.playback} type="button" aria-label={playing ? media.pause : media.play} title={playing ? media.pause : media.play} onClick={togglePlayback}>
        {playing ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
      </button>
    </div>
  );
}
