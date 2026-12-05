import Image from "next/image";
import StoryImageDisclosure from "@/components/story/StoryImageDisclosure";
import { ArrowDown, ArrowRight } from "lucide-react";
import s from "./english-story.module.css";

const chapters = [
  {
    id: "from-home", number:"01", short:"The beginnings", title:"Every home has a story",
    image:"/images/story/story-intro.jpg.jpg",
    alt:"Hands preparing a tray of handmade sweets at a family worktable",
    caption:"The work starts long before it reaches the stall.",
    paragraphs:[
      "A recipe handed down at home. A craft learned at a family table. Something that brings a place to mind long after you’ve left it. Many of these products were known only to the people who lived nearby. That’s where Bastah Mart began.",
      "A bastah is a market stall. At a traditional souk, you could ask who made something, hear how they made it and come back to the same family. We wanted shopping online to feel a little more like that.",
    ],
  },
  {
    id: "behind-the-stall", number:"02", short:"The makers", title:"More than a product",
    image:"/images/story/story-heritage.jpg.jpg",
    alt:"Two people talking beside a stall of goods in a traditional Saudi market",
    caption:"At a souk, the conversation is part of the visit.",
    paragraphs:[
      "A handmade piece takes years to learn. A familiar sweet may carry the memory of a mother or grandmother. That’s why we give each stall room for more than a price and a product photo. Makers can tell their own story, share their process and show people what they do well.",
      "From Sadu weaving to family recipes, traditions stay alive when the people who practise them can find customers who value their work. The stall gives them a place to start without having to build an online shop of their own.",
    ],
  },
  {
    id: "where-next", number:"03", short:"What comes next", title:"A Saudi souk, open to more people",
    image:"/images/story/story-experience.jpg.jpg",
    alt:"A maker wrapping a parcel beside jars and a stack of small boxes",
    caption:"A little care goes into what you take home.",
    paragraphs:[
      "A shopper might find a familiar taste or a handmade piece with a story of its own. Delivery is within Saudi Arabia and depends on the stall and local coverage.",
      "We’re building around what families and shoppers tell us they need. Tools like Munira can help sellers present their products, but the work, the voice and the story belong to the people behind the stall.",
    ],
  },
] as const;

export default function EnglishStory() {
  return (
    <article className={s.story} aria-labelledby="our-story-title">
      <header className={s.hero}>
        <div className={s.intro}>
          <p className={s.kicker}>Our story · Bastah Mart</p>
          <h1 id="our-story-title">From Saudi homes <em>to the souk.</em></h1>
          <p>We built Bastah Mart so you could find what Saudi families make, and get to know the people who make it.</p>
          <a className={s.heroLink} href="#from-home">Read our story <ArrowDown size={17} aria-hidden="true" /></a>
        </div>
        <div className={s.cover}>
          <Image src="/images/story/story-hero.jpg.jpg" alt="Makers and visitors meeting beneath the arches of a traditional Saudi souk" fill priority sizes="(max-width: 760px) 94vw, (max-width: 1400px) 50vw, 740px" />
          <StoryImageDisclosure src="/images/story/story-hero.jpg.jpg" locale="en" />
        </div>
      </header>

      <nav className={s.chapterNav} aria-label="Story chapters">
        {chapters.map(chapter => <a key={chapter.id} href={`#${chapter.id}`}><span aria-hidden="true">{chapter.number}</span>{chapter.short}</a>)}
      </nav>

      <div className={s.chapters}>
        {chapters.map(chapter => (
          <section id={chapter.id} key={chapter.id} className={s.chapter} aria-labelledby={`${chapter.id}-title`}>
            <figure className={s.figure}>
              <div className={s.photo}>
                <Image src={chapter.image} alt={chapter.alt} fill sizes="(max-width: 760px) 92vw, (max-width: 1400px) 48vw, 650px" />
                <StoryImageDisclosure src={chapter.image} locale="en" />
              </div>
              <figcaption>{chapter.caption}</figcaption>
            </figure>
            <div className={s.copy}>
              <p className={s.chapterLabel}><span>{chapter.number}</span> {chapter.short}</p>
              <h2 id={`${chapter.id}-title`}>{chapter.title}</h2>
              {chapter.paragraphs.map(p => <p key={p}>{p}</p>)}
            </div>
          </section>
        ))}
      </div>

      <section className={s.closing} aria-labelledby="our-story-next">
        <div>
          <p className={s.kicker}>Your turn to explore</p>
          <h2 id="our-story-next">Meet the people behind the stalls.</h2>
        </div>
        <div className={s.actions}>
          <a className={s.primary} href="/en/marketplace?view=stores#stores">Explore the souk <ArrowRight size={17} aria-hidden="true" /></a>
          <a href="/en/blog">Read the Bastah Journal <ArrowRight size={17} aria-hidden="true" /></a>
          <a href="/story" hrefLang="ar">Read this story in Arabic</a>
        </div>
      </section>
    </article>
  );
}
