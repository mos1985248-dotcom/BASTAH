import { connection } from "next/server";
import type { SupportLocale } from "@/lib/munira/support-guide";
import { getPublicSupportSettings } from "@/lib/support/settings";
import s from "./support-form.module.css";

const contactCopy = {
  ar: { title: "قنوات التواصل", email: "البريد الإلكتروني", whatsapp: "واتساب", responseTime: "وقت الرد" },
  en: { title: "Contact options", email: "Email", whatsapp: "WhatsApp", responseTime: "Response time" },
} as const;

export default async function SupportContactChannels({ locale }: { locale: SupportLocale }) {
  // Use the same runtime settings as the form, not a separate build-time snapshot.
  await connection();
  const { email, whatsappNumber, slaText } = getPublicSupportSettings();
  if (!email && !whatsappNumber && !slaText) return null;

  const copy = contactCopy[locale];
  return (
    <section className={`${s.copy} ${s.contacts}`} aria-labelledby="support-contact-title">
      <h2 id="support-contact-title">{copy.title}</h2>
      <dl>
        {email && <>
          <dt>{copy.email}</dt>
          <dd><a href={`mailto:${encodeURIComponent(email).replace("%40", "@")}`}><bdi>{email}</bdi></a></dd>
        </>}
        {whatsappNumber && <>
          <dt>{copy.whatsapp}</dt>
          <dd><a href={`https://wa.me/${whatsappNumber.slice(1)}`} aria-label={`${copy.whatsapp}: ${whatsappNumber}`}><bdi>{whatsappNumber}</bdi></a></dd>
        </>}
        {slaText && <>
          <dt>{copy.responseTime}</dt>
          <dd><bdi>{slaText}</bdi></dd>
        </>}
      </dl>
    </section>
  );
}
