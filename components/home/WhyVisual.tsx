// components/home/WhyVisual.tsx
import Image from "next/image";
import { t } from "@/theme";
import { homeImages } from "./homeImages";
import s from "./why.module.css";

export default function WhyVisual() {
  const { src, alt } = homeImages.why;
  return (
    <div className={s.visual}>
      {src ? (
        <Image src={src} alt={alt} fill sizes="(max-width: 767px) calc(100vw - 50px), (max-width: 899px) calc(100vw - 70px), (max-width: 1200px) 40vw, 500px" className={s.image} />
      ) : (
        <span className={s.mark} aria-hidden="true" style={{ fontFamily: t.typography.fontFamily.display }}>
          ب
        </span>
      )}
    </div>
  );
}
