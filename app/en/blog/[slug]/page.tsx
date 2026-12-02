import type {Metadata} from "next";
import {notFound} from "next/navigation";
import {cache} from "react";
import {prisma} from "@/lib/prisma";
import {blogCoverImage} from "@/lib/blog-covers";
import {launchTranslation} from "@/lib/i18n/launch-blog-en";
import s from "../../english.module.css";
export const dynamic="force-dynamic";
const read=cache((slug:string)=>prisma.blogPost.findFirst({where:{slug,isPublished:true},select:{titleAr:true,titleEn:true,excerptEn:true,contentAr:true,contentEn:true,coverImage:true,publishedAt:true,authorName:true}}));
type Props={params:Promise<{slug:string}>};
export async function generateMetadata({params}:Props):Promise<Metadata>{const {slug}=await params;const post=await read(slug);const tr=post?launchTranslation(slug,post.contentAr):null;return {title:post?.titleEn||tr?.title||post?.titleAr||"Article unavailable",description:post?.excerptEn??tr?.excerpt??undefined,alternates:{canonical:"/en/blog/"+encodeURIComponent(slug),languages:{ar:"/blog/"+encodeURIComponent(slug),en:"/en/blog/"+encodeURIComponent(slug)}}}}
export default async function Page({params}:Props){const {slug}=await params;const post=await read(slug);if(!post)notFound();const tr=launchTranslation(slug,post.contentAr);const translated=Boolean(post.contentEn?.trim()||tr);const body=post.contentEn?.trim()||tr?.content||post.contentAr;const cover=blogCoverImage(slug,post.coverImage);return <article className={s.article}><a href="/en/blog">← Back to the journal</a><h1><bdi>{post.titleEn?.trim()||tr?.title||post.titleAr}</bdi></h1>{(post.excerptEn||tr?.excerpt)&&<p>{post.excerptEn||tr?.excerpt}</p>}<p className={s.note}>{post.authorName&&<bdi>{post.authorName}</bdi>} {post.publishedAt?.toLocaleDateString("en-GB",{timeZone:"Asia/Riyadh"})}</p>{cover&&<img src={cover} alt="" style={{width:"100%",borderRadius:12}}/>}{!translated&&<p className={s.note}>The English translation is not yet available. The original Arabic text appears below.</p>}<div lang={translated?"en":"ar"} dir={translated?"ltr":"rtl"}>{body.trim().split(/\n\s*\n/).filter(Boolean).map((block,i)=><p key={i} style={{whiteSpace:"pre-wrap"}}>{block}</p>)}</div><p><a href={"/blog/"+encodeURIComponent(slug)}>Read the Arabic original</a></p></article>}
