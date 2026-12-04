// components/store/StoreStoryAndBadges.tsx
// الشارات الثابتة تعكس قدرات المنصة الفعلية وليست ميزة خاصة بمتجر معيّن.
import { BadgeCheck, Clock, Leaf, ShieldCheck, Store as StoreIcon, Tag, Truck, type LucideIcon } from "lucide-react";
import { t } from "@/theme";
import { uiVars } from "@/components/ui/vars";
import sec from "./sections.module.css";
import type { StoreDetail } from "./types";
import s from "./about.module.css";
import StoreStoryVideo from "./StoreStoryVideo";
import { resolveStoreVideo } from "@/lib/store-video";

const PLATFORM_BADGES: { label: string; Icon: LucideIcon }[] = [
  { label: "منتج سعودي", Icon: Leaf },
  { label: "دفع آمن", Icon: ShieldCheck },
  { label: "شحن آمن", Icon: Truck },
  { label: "استجابة سريعة", Icon: Clock },
];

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
    ...(store.publicInfo?.storyTags ?? []).map((label) => ({ label, Icon: Tag })),
    ...(english ? [{ label: "Saudi products", Icon: Leaf }, { label: "Secure payment", Icon: ShieldCheck }, { label: "Safe delivery", Icon: Truck }] : PLATFORM_BADGES),
  ];

  return (
    <section
      aria-label={english ? "The stall’s story and commitments" : "حكاية أهل البسطة ومزاياها"}
      className={sec.section}
      style={{ ...uiVars, maxWidth: t.layout.containerMaxWidth, direction: "inherit" }}
    >
      <div className={`${s.story} ${video ? s.storyHasVideo : s.storyFull}`}>
        <div className={s.storyCard}>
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
            ) : <p className={s.storyText}>This stall has not shared its story yet.</p> : (
              <p className={s.storyText} dir="auto">{store.publicInfo?.storyAr || "أهل البسطة لم يرووا حكايتهم بعد."}</p>
            )}
            <div className={s.storySeal} aria-hidden="true"><span /><i /><span /></div>
          </div>
        </div>

        {video && <StoreStoryVideo key={video.href} video={video} english={english} />}
      </div>

        <div className={s.trust}>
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
        </div>
    </section>
  );
}
