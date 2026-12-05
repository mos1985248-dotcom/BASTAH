// components/story/StoryHero.tsx
import Image from "next/image";
import StoryImageDisclosure from "./StoryImageDisclosure";
import PillarIcon, { type Pillar } from "./PillarIcon";
import { HERO } from "./story-content";
import s from "./story.module.css";

export default function StoryHero() {
  return (
    <section className={s.hero}>
      <div className={s.wrap}>
        <div className={s.storyBanner}>
          <Image src={HERO.img.src} alt="" fill priority sizes="(max-width: 1180px) 100vw, 1180px" className={s.storyBannerImage} />
          <div className={s.storyBannerContent}>
            <span className={s.kicker}>{HERO.kicker}</span>
            <h1 className={`${s.h1} ${s.display}`}>
              {HERO.titleLines.map((line) => <span key={line}>{line}</span>)}
            </h1>
            <p className={s.lead}>{HERO.lead}</p>
            <StoryImageDisclosure src={HERO.img.src} inline />
          </div>
        </div>

        <div className={s.pillars}>
          {HERO.pillars.map(({ pillar, label }) => (
            <div key={pillar} className={s.pillar}>
              <span className={s.pillarIcon}>
                <PillarIcon pillar={pillar as Pillar} />
              </span>
              {label}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
