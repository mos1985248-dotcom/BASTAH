// components/store/StoreStoryAndBadges.tsx
// الشارات تعرض التوثيق والوصف، لا وعودًا أو أرقامًا غير مقاسة.
import { BadgeCheck, Store as StoreIcon, Tag, type LucideIcon } from "lucide-react";
import { t } from "@/theme";
import { uiVars } from "@/components/ui/vars";
import sec from "./sections.module.css";
import type { StoreDetail } from "./types";
import s from "./about.module.css";
import StoreStoryVideo from "./StoreStoryVideo";
import { resolveStoreVideo } from "@/lib/store-video";

const unsupportedSignal = /سرعة الرد|استجابة سريعة|متوسط التجهيز|الأكثر (?:مبيع|طلب)|bestseller|most (?:popular|ordered)|response time|preparation time/i;

export default function StoreStoryAndBadges({ store, english = false, localizedStory }: {
  store: StoreDetail;
  english?: boolean;
  localizedStory?: string | null;
}) {
  const translatedStory = store.publicInfo?.storyEn?.trim() || localizedStory?.trim();
  const original = store.publicInfo?.storyAr?.trim() || store.description?.trim();
  const image = store.bannerImages?.[0] ?? null;
  const video = resolveStoreVideo(store.publicInfo?.videoUrl);
  const badges: { label: string; Icon: LucideIcon }[] = [
    ...(store.isVerified ? [{ label: english ? "Verified stall" : "بسطة موثّقة", Icon: BadgeCheck }] : []),
    ...Array.from(new Set((store.publicInfo?.storyTags ?? []).map(label => label.trim())))
      .filter(label => label && !unsupportedSignal.test(label)).map(label => ({ label, Icon: Tag })),
  ];

  const hasStory = !!(translatedStory || original || image);
  if (!hasStory && !video && !badges.length) return null;

  return (
    <section
      aria-label={english ? "The stall’s story and commitments" : "حكاية أهل البسطة ومزاياها"}
      className={sec.section}
      style={{ ...uiVars, maxWidth: t.layout.containerMaxWidth, direction: "inherit" }}
    >
      {(hasStory || video) && <div className={`${s.story} ${video && hasStory ? s.storyHasVideo : s.storyFull}`}>
        {hasStory && <div className={s.storyCard}>
          {image && <div className={s.storyImage} role="img" aria-label={english ? "Photo from the stall" : `صورة من ${store.nameAr}`} style={{ backgroundImage: `url(${image})` }} />}
          <div className={s.storyBody}>
            <span className={s.storyCorner} aria-hidden="true" />
            <span className={s.storyCornerEnd} aria-hidden="true" />
            <div className={s.storyOrnament} aria-hidden="true"><span /><i /><span /></div>
            <h2 className={s.storyTitle}>{english ? "The story behind the stall" : "حكاية أهل البسطة"}</h2>
            {english ? translatedStory ? <p className={s.storyText}>{translatedStory}</p> : original ? (
              <details><summary>Read the seller’s original story</summary>
                <p className={s.storyText} dir="auto" lang={/\p{Script=Arabic}/u.test(original) ? "ar" : undefined}>{original}</p>
              </details>
            ) : null : original ? (
              <p className={s.storyText} dir="auto">{original}</p>
            ) : null}
            <div className={s.storySeal} aria-hidden="true"><span /><i /><span /></div>
          </div>
        </div>}

        {video && <StoreStoryVideo key={video.href} video={video} english={english} />}
      </div>}

        {badges.length > 0 && <div className={s.trust}>
          <div className={s.trustHeading}>
            <span className={s.trustLogo} aria-hidden="true" style={store.logo ? { backgroundImage: `url(${store.logo})` } : undefined}>
              {!store.logo && <StoreIcon size={20} strokeWidth={1.7} />}
            </span>
            <h2 className={s.trustTitle}>{english ? "Shop with confidence" : "تسوّق من بسطتنا بثقة"}</h2>
          </div>
          <ul className={s.badges}>
            {badges.map(({ label, Icon }) => (
              <li key={label} className={s.badge}>
                <Icon size={17} strokeWidth={1.7} aria-hidden="true" />
                {label}
              </li>
            ))}
          </ul>
        </div>}
    </section>
  );
}
