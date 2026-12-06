import { getPagePlans } from "@/lib/public-page-data";
import { bilingualMetadata, pageDescription, unpublishedMetadata } from "@/lib/share-metadata";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Image from "next/image";
import { legalPages } from "@/lib/i18n/legal-en";
import { editorialPages, faqGroupsEn } from "@/lib/i18n/editorial-en";
import EnglishPlans from "@/components/i18n/EnglishPlans";
import EnglishStory from "@/components/i18n/story/EnglishStory";
import { formatNumber } from "@/lib/format-number";
import { SHIPPING_COMMISSION_SAR } from "@/src/config/site";
import s from "../english.module.css";
const pages={...legalPages,...editorialPages};
const slugs=[...Object.keys(pages),"faq","pricing"];
type Props={params:Promise<{slug:string}>};
export function generateStaticParams(){return slugs.map(slug=>({slug}));}
export const dynamicParams=false;
export async function generateMetadata({params}:Props):Promise<Metadata>{
 const {slug}=await params;
 const title=pages[slug]?.title??(slug==="faq"?"Frequently asked questions":slug==="pricing"?"Seller plans":"Page not found");
 if(!slugs.includes(slug)) return unpublishedMetadata("en");
 const descriptions: Record<string, string> = {
   story: "Meet the families and makers who inspired Bastah Mart, a digital souk for Saudi craftsmanship.",
   pricing: "Compare Bastah Mart subscription plans for Saudi family-run stalls and artisans.",
   faq: "Find answers about shopping the Saudi souk, using your account and opening a stall.",
 };
 return bilingualMetadata("en", "/" + slug, {
   title,
   description: pageDescription(descriptions[slug] ?? pages[slug]?.sections[0]?.paragraphs[0], "Find out more about Bastah Mart and the Saudi souk."),
 });
}
export default async function EnglishPublicPage({params}:Props){
 const {slug}=await params;
 if(slug==="story")return <EnglishStory />;
 if(slug==="pricing")return <article className={s.wrap}><div className={s.section}><div className={s.heading}><h1>Seller plans</h1><p>No commission on sales. Fixed monthly subscription; SAR {formatNumber(SHIPPING_COMMISSION_SAR, "en")} shipping service fee per shipment through a carrier, excluding shipping costs.</p></div><EnglishPlans plans={await getPagePlans()} pricingPage /><p className={s.note}>New stalls open on Beginning. You can review and confirm any paid plan after your stall is set up.</p></div></article>;
 if(slug==="faq")return <article className={s.article}><h1>Frequently asked questions</h1><p>Help for visitors, shoppers and local business owners.</p>{faqGroupsEn.map(group=><section key={group.title}><h2>{group.title}</h2>{group.items.map(([q,a,href])=><details key={q}><summary>{q}</summary><p>{a}</p>{href&&<p><a href={href}>Public support form</a></p>}</details>)}</section>)}<h2>Need more help?</h2><p>Contact the stall about a product or order. For platform issues, you can send a support request without an account.</p><a href="/en/support">Support</a></article>;
 const page=pages[slug];
 if(!page||!slugs.includes(slug))notFound();
 const editorial=slug==="about";
 return <article className={s.article}><h1>{page.title}</h1>{editorial&&<Image src="/images/about/company-hero.jpg" alt="Local Saudi business and products" width={780} height={400} sizes="(max-width: 820px) 100vw, 740px" loading="lazy" style={{width:"100%",height:"auto",borderRadius:12}}/>}
 {page.sections.map((section,index)=><section key={section.title} id={slug==="terms"&&index===4?"returns":slug==="privacy"&&index===5?"cookies":undefined}><h2>{section.title}</h2>{section.paragraphs.map((paragraph,i)=><p key={i}>{paragraph}</p>)}{section.links&&<p>{section.links.map(([href,label],i)=><span key={href}>{i>0?" · ":""}<a href={href}>{label}</a></span>)}</p>}</section>)}
 <p className={s.note}><a href={"/"+slug} lang="ar">Read the Arabic original</a>{!editorial&&" · English translation for review."}</p></article>;
}
