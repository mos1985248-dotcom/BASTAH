import Image from "next/image";
import { SOCIAL_LINKS } from "@/lib/social-links";
import FooterOperator from "@/components/layout/FooterOperator";
import s from "./english-footer.module.css";

const groups = [
  { title: "About Bastah", items: [["/en/about", "About us"], ["/en/story", "Our story"], ["/en/pricing", "Seller plans"], ["/en/blog", "Journal"], ["/en/register?role=seller", "Open a stall"]] },
  { title: "The souk", items: [["/en/marketplace?view=stores#stores", "Heritage Souk"], ["/en#categories", "Shop by category"], ["/en/offers", "Offers"], ["/en/login", "Sign in"]] },
  { title: "Help", items: [["/en/faq", "Frequently asked questions"], ["/en/support", "Support"], ["/en/reset-password", "Reset password"]] },
  { title: "Policies", items: [["/en/terms", "Terms and conditions"], ["/en/privacy", "Privacy policy"], ["/en/shipping-policy", "Shipping and delivery"], ["/en/returns-policy", "Returns and cancellations"], ["/en/payment-policy", "Payment policy"]] },
];
const socialLabels = { instagram:"Instagram", tiktok:"TikTok", snapchat:"Snapchat", x:"X", whatsapp:"WhatsApp" } as const;

export default function EnglishFooter() {
  const socials = (Object.keys(socialLabels) as (keyof typeof socialLabels)[]).flatMap(name => {
    const url = SOCIAL_LINKS[name];
    return url ? [{ name:socialLabels[name], url }] : [];
  });
  return (
    <footer className={s.footer}>
      <div className={s.inner}>
        <div className={s.brand}>
          <a href="/en" className={s.brandLink} aria-label="Bastah Mart home">
            <span className={s.badge} data-footer-logo><Image src="/images/logo-icon.png" alt="" width={48} height={48} /></span>
            <span>Bastah Mart</span>
          </a>
          <p>Discover the work of Saudi makers and family businesses in a marketplace inspired by the traditional souk.</p>
        </div>
        <div className={s.groups}>
          {groups.map(({title,items}) => <nav key={title} aria-label={title} className={s.group}>
            <h2>{title}</h2>
            <ul>{items.map(([href,label]) => <li key={href}><a href={href}>{label}</a></li>)}</ul>
          </nav>)}
        </div>
      </div>
      <div className={s.bottom}>
        <small>© 2026 Bastah Mart. All rights reserved.</small>
        {socials.length > 0 && <nav aria-label="Bastah Mart on social media" className={s.social}>
          {socials.map(({name,url}) => <a key={name} href={url} target="_blank" rel="noopener noreferrer">{name}</a>)}
        </nav>}
        <FooterOperator locale="en" className={s.operator} />
      </div>
    </footer>
  );
}
