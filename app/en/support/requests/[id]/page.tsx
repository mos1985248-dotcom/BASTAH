import type { Metadata } from "next";
import { notFound } from "next/navigation";
import EnglishOwnedRequest from "@/components/support/EnglishOwnedRequest";

export const metadata: Metadata = { title: "Support request", robots: { index:false,follow:false } };
export default async function Page({ params }: { params: Promise<{ id:string }> }) {
  const { id } = await params;
  if (!/^[a-z0-9_-]{1,128}$/i.test(id)) notFound();
  return <EnglishOwnedRequest id={id} />;
}
