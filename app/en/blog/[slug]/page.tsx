import JournalImage from "@/components/blog/JournalImage";
import { blogCoverImage } from "@/lib/blog-covers";
import { bilingualMetadata, pageDescription, unpublishedMetadata } from "@/lib/share-metadata";
import { qualifiedShareImage } from "@/lib/share-image-source";
import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";
import { cache } from "react";
import { platformAuthorName } from "@/lib/brand";
import { prisma } from "@/lib/prisma";
import { journalCategory, journalCover, journalDate, journalText } from "../journal-content";
import s from "../journal.module.css";

export const dynamic = "force-dynamic";
const read = cache((slug: string) => prisma.blogPost.findFirst({
  where: { slug, isPublished: true },
  select: {
    slug: true, titleAr: true, titleEn: true, excerptEn: true, contentAr: true,
    contentEn: true, category: true, coverImage: true, publishedAt: true, authorName: true,
  },
}));
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await read(slug);
  if (!post) return unpublishedMetadata("en");
  const text = journalText(post);
  return bilingualMetadata("en", "/blog/" + encodeURIComponent(slug), {
    title: text.title,
    description: pageDescription(text.translated ? text.excerpt : null, "Read this article from the Bastah Journal about the Saudi souk and its makers."),
    type: "article",
    image: qualifiedShareImage("article", slug, [blogCoverImage(slug, post.coverImage)]),
  });
}

export default async function JournalArticle({ params }: Props) {
  const { slug } = await params;
  const post = await read(slug);
  if (!post) notFound();
  const story = journalText(post);
  const category = journalCategory(post.category);
  const cover = journalCover(slug, post.coverImage, story.cover);
  const author = platformAuthorName(post.authorName, "en");
  const original = "/blog/" + encodeURIComponent(slug);

  return (
    <article className={s.article}>
      <div className={s.frame}>
        <a className={s.back} href="/en/blog"><ArrowLeft size={17} aria-hidden="true" /> Back to the journal</a>
        <header className={s.articleHeader}>
          <p className={s.kicker}>The Bastah Journal</p>
          <h1><bdi lang={story.titleLang}>{story.title}</bdi></h1>
          {story.excerpt && <p className={s.deck}>{story.excerpt}</p>}
          {(category || author || post.publishedAt) && (
            <p className={s.meta}>
              {category && <span>{category}</span>}
              {author && <bdi>{author}</bdi>}
              {post.publishedAt && <time dateTime={post.publishedAt.toISOString()}>{journalDate(post.publishedAt)}</time>}
            </p>
          )}
        </header>
        {cover && (
          <JournalImage className={s.articleImage} src={cover} alt="" cover sizes="(max-width: 1180px) 100vw, 1180px" />
        )}
      </div>
      <div className={s.reading}>
        {!story.translated && <p className={s.notice}>An English translation is not yet available. Read the Arabic text below.</p>}
        <div lang={story.translated ? "en" : "ar"} dir={story.translated ? "ltr" : "rtl"}>
          {story.body.replaceAll("فريق تصميم", "خدمات تصميم").replaceAll("a design team", "design services").trim().split(/\n\s*\n/).filter(Boolean).map((block, index) => {
            const line = block.indexOf("\n");
            return story.bundledBody && line > 0
              ? <section key={index}><h2>{block.slice(0, line)}</h2><p>{block.slice(line + 1)}</p></section>
              : <p key={index}>{block}</p>;
          })}
        </div>
        <footer className={s.articleFooter}>
          <a href={original}>Read the Arabic original <span lang="ar" dir="rtl">العربية</span></a>
          <a href="/en/blog">More from the journal</a>
        </footer>
      </div>
    </article>
  );
}
