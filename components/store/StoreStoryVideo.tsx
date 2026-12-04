"use client";
import { useState } from "react";
import { PlayCircle } from "lucide-react";
import type { StoreVideo } from "@/lib/store-video";
import s from "./about.module.css";

export default function StoreStoryVideo({ video, english = false }: { video: StoreVideo; english?: boolean }) {
  const [playing, setPlaying] = useState(false);
  return <section id="store-story-video" className={s.storyVideoCard} aria-label={english ? "Stall video" : "فيديو البسطة"}>
    <h2 className={s.storyVideoTitle}>{english ? "Take a video tour" : "جولة في البسطة"}</h2>
    <div className={s.storyVideoFrame}>
      {video.kind === "link" ? <a className={s.storyVideoPlay} href={video.href} target="_blank" rel="noopener noreferrer"><PlayCircle size={44} aria-hidden="true"/>{english ? "Watch the tour" : "شاهد فيديو البسطة"}</a>
        : !playing ? <button className={s.storyVideoPlay} type="button" onClick={() => setPlaying(true)}><PlayCircle size={44} aria-hidden="true"/>{english ? "Watch the tour" : "شاهد فيديو البسطة"}</button>
        : video.kind === "embed" ? <iframe src={video.src} title={english ? "Stall video" : "فيديو البسطة"} allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
        : <video src={video.src} controls autoPlay playsInline preload="none" />}
    </div>
    {video.kind !== "link" && <a className={s.storyVideoLink} href={video.href} target="_blank" rel="noopener noreferrer">{english ? "Open video in a new tab" : "فتح الفيديو في نافذة جديدة"}</a>}
  </section>;
}
