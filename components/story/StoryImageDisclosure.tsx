import { isGeneratedStoryImage } from "@/lib/story-image-provenance";
import s from "./story.module.css";

export default function StoryImageDisclosure({ src, locale = "ar", inline = false }: {
  src: string; locale?: "ar" | "en"; inline?: boolean;
}) {
  if (!isGeneratedStoryImage(src)) return null;
  return <span className={inline ? s.imageDisclosureInline : s.imageDisclosure}>{locale === "ar" ? "صورة مولّدة" : "AI-generated image"}</span>;
}
