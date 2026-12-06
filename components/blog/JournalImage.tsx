import Image from "next/image";
import { canOptimizePublicImage } from "@/lib/public-image";

export default function JournalImage({ src, alt, sizes, className, cover = false, tile = false }: {
  src: string;
  alt: string;
  sizes: string;
  className?: string;
  cover?: boolean;
  tile?: boolean;
}) {
  const style = tile ? ({ width: "100%", height: "100%", objectFit: "contain", display: "block" } as const) : { height: "auto" };
  if (canOptimizePublicImage(src)) {
    return <Image src={src} alt={alt} className={className} style={style} width={960} height={540}
      sizes={sizes} priority={cover} loading={cover ? undefined : "lazy"} />;
  }
  // Keep legacy editorial image hosts working without broadening the optimiser.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} className={className} style={style} loading={cover ? "eager" : "lazy"}
    fetchPriority={cover ? "high" : "auto"} decoding="async" />;
}
