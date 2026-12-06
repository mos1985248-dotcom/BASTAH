import JournalImage from "@/components/blog/JournalImage";
import { bilingualMetadata } from "@/lib/share-metadata";
import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { journalCategory, journalCover, journalDate, journalText } from "./journal-content";
import s from "./journal.module.css";

export const metadata: Metadata = bilingualMetadata("en", "/blog", {
  title: "The Bastah Journal",
  description: "Advice for stall owners and platform news from Bastah Mart.",
});
export const dynamic = "force-dynamic";

export default async function EnglishJournal() {
  const posts = await prisma.blogPost.findMany({
    where: { isPublished: true },
    orderBy: [{ isFeatured: "desc" }, { publishedAt: "desc" }],
    take: 50,
    select: {
      id: true, slug: true, titleAr: true, titleEn: true, excerptEn: true,
      category: true, isFeatured: true, contentEn: true, contentAr: true, coverImage: true, publishedAt: true,
    },
  });

  return (
    <div className={s.frame}>
      <header className={s.masthead}>
        <p className={s.kicker}>From the Saudi souk</p>
        <h1>The Bastah Journal</h1>
        <p>Advice for stall owners and platform news, from pricing and photography to updates from Bastah Mart.</p>
      </header>
      {posts.length === 0 ? <p className={s.empty}>No articles yet. Explore <a href="/en/marketplace?view=stores">the souk</a> in the meantime.</p> : (
        <section className={s.stories} aria-label="Journal articles">
          {posts.map((post, index) => {
            const story = journalText(post);
            const category = journalCategory(post.category);
            const cover = journalCover(post.slug, post.coverImage, story.cover);
            return (
              <article className={index === 0 ? s.feature : s.card} key={post.id}>
                <a href={"/en/blog/" + encodeURIComponent(post.slug)} className={s.cardLink}>
                  {cover && (
                    <JournalImage className={s.image} src={cover} alt="" cover={index === 0}
                      sizes={index === 0 ? "(max-width: 760px) 100vw, 50vw" : "(max-width: 760px) 100vw, 33vw"} />
                  )}
                  <div className={s.cardBody}>
                    {post.isFeatured && <p className={s.kicker}>Featured</p>}
                    <p className={s.meta}>
                      {category && <span>{category}</span>}
                      {post.publishedAt && <time dateTime={post.publishedAt.toISOString()}>{journalDate(post.publishedAt)}</time>}
                      {!story.translated && <span>Original Arabic article</span>}
                    </p>
                    <h2><bdi lang={story.titleLang}>{story.title}</bdi></h2>
                    {story.excerpt && <p className={s.excerpt}>{story.excerpt}</p>}
                    <span className={s.read}>Read article <ArrowRight size={16} aria-hidden="true" /></span>
                  </div>
                </a>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
