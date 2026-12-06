import { bilingualMetadata } from "@/lib/share-metadata";
import type { Metadata } from "next";
import SupportContactChannels from "@/components/support/SupportContactChannels";
import SupportForm from "@/components/support/SupportForm";
import s from "@/components/support/support-form.module.css";

export const metadata: Metadata = bilingualMetadata("en", "/support", {
  title: "Support request",
  description: "Send a Bastah Mart support request or track an existing ticket without signing in.",
});

export default function SupportPage() {
  return <section className={s.page} lang="en" dir="ltr" data-munira-clear>
    <div className={s.card}>
      <h1>Support request</h1>
      <p>Send a support request or track an existing ticket without signing in.</p>
      <p className={s.copy}><a href="/en/support/track">Track a ticket</a> · <a href="/en/faq">Frequently asked questions</a></p>
      <SupportContactChannels locale="en" />
      <SupportForm locale="en" />
    </div>
  </section>;
}
