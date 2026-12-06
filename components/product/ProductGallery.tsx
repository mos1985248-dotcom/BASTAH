// components/product/ProductGallery.tsx
"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import { canOptimizePublicImage } from "@/lib/public-image";
import { Maximize2, Play, ShoppingBag, Star, X } from "lucide-react";
import { uiVars } from "@/components/ui/vars";
import type { ProductImageItem } from "./types";
import s from "./gallery.module.css";

interface Props {
  images: ProductImageItem[];
  mainImage: string | null;
  videoUrl: string | null;
  nameAr: string;
  isFeatured: boolean;
  english?: boolean;
}

export default function ProductGallery({ images, mainImage, videoUrl, nameAr, isFeatured, english = false }: Props) {
  const gallery = images.length > 0 ? images.map((i) => i.url) : mainImage ? [mainImage] : [];
  const [active, setActive] = useState<number | "video">(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const src = active === "video" ? null : gallery[active];

  useEffect(() => {
    if (!zoomOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setZoomOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zoomOpen]);

  return (
    <div className={s.gallery} style={uiVars}>
      <div className={s.frame}>
      <div className={s.main}>
        {active === "video" && videoUrl ? (
          <video src={videoUrl} className={s.video} autoPlay muted loop playsInline controls />
        ) : (
          src ? (
            canOptimizePublicImage(src) ? (
              <Image src={src} alt={nameAr} className={s.mainImage} fill
                sizes="(max-width: 700px) 100vw, (max-width: 1280px) 50vw, 640px"
                loading="eager" fetchPriority={active === 0 ? "high" : "auto"} />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={src} alt={nameAr} className={s.mainImage} loading="eager" fetchPriority={active === 0 ? "high" : "auto"} decoding="async" />
            )
          ) : <ShoppingBag size={64} strokeWidth={1.2} aria-hidden="true" />
        )}

        {isFeatured && active !== "video" && (
          <span className={s.badge}>
            <Star size={14} strokeWidth={2} fill="currentColor" aria-hidden="true" />
            {english ? "Featured product" : "منتج مميز"}
          </span>
        )}
        {gallery.length > 1 && active !== "video" && (
          <span className={s.count}>{(active as number) + 1} / {gallery.length}</span>
        )}
        {src && active !== "video" && (
          <button type="button" className={s.zoom} onClick={() => setZoomOpen(true)} aria-label={english ? "Zoom product image" : "تكبير الصورة"}>
            <Maximize2 size={18} strokeWidth={1.8} />
          </button>
        )}
      </div>
      </div>

      {(gallery.length > 1 || videoUrl) && (
        <div className={s.thumbs} role="group" aria-label={english ? "Product gallery" : "صور المنتج"}>
          {gallery.map((url, i) => (
            <button
              key={url + i}
              type="button"
              className={`${s.thumb} ${active === i ? s.thumbOn : ""}`}
              style={{ backgroundImage: `url(${images[i]?.thumbnailUrl || url})` }}
              onClick={() => setActive(i)}
              aria-label={english ? `Image ${i + 1}` : `صورة ${i + 1}`}
              aria-current={active === i ? "true" : undefined}
            />
          ))}
          {videoUrl && (
            <button
              type="button"
              className={`${s.thumb} ${active === "video" ? s.thumbOn : ""}`}
              onClick={() => setActive("video")}
              aria-label={english ? "Product video" : "فيديو المنتج"}
              aria-current={active === "video" ? "true" : undefined}
            >
              <Play size={22} strokeWidth={1.8} aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      {zoomOpen && src && (
        <div className={s.lightbox} role="dialog" aria-modal="true" aria-label={english ? `Enlarged image of ${nameAr}` : `تكبير صورة ${nameAr}`} onClick={() => setZoomOpen(false)}>
          <button type="button" className={s.close} onClick={() => setZoomOpen(false)} aria-label={english ? "Close" : "إغلاق"}>
            <X size={22} strokeWidth={1.9} />
          </button>
          <div
            className={s.lightboxImg}
            role="img"
            aria-label={nameAr}
            style={{ backgroundImage: `url(${src})` }}
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
