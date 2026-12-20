import { Gift, MapPin, Wallet } from "lucide-react";
import s from "@/app/en/english.module.css";

const steps = [
  {
    Icon: Gift,
    title: "Find a gift with a story",
    text: "Start with Qassim dates, local honey, oud or pieces for the home. The stall page tells you who you’re buying from.",
    href: "#categories",
    action: "Explore gift ideas",
  },
  {
    Icon: Wallet,
    title: "Prices are in Saudi riyals",
    text: "SAR means Saudi riyals. Review the price and the delivery cost shown for your order before confirming.",
    href: "/en/payment-policy",
    action: "How payment works",
  },
  {
    Icon: MapPin,
    title: "Check delivery or pickup",
    text: "Delivery depends on each stall and your address. If pickup is available, you’ll see it among the order options.",
    href: "/en/shipping-policy",
    action: "Read the delivery guide",
  },
];

export default function EnglishVisitorGuide() {
  return (
    <section data-section-reveal="" id="visiting" className={s.visitorGuide} aria-labelledby="visiting-title">
      <header className={s.heading}>
        <span className={s.visitorKicker}>A visitor’s guide</span>
        <h2 id="visiting-title">Shopping while visiting Saudi Arabia?</h2>
        <p>A few things to know before you order from a local stall.</p>
      </header>
      <ul className={s.visitorSteps}>
        {steps.map(({ Icon, title, text, href, action }) => (
          <li key={title} className={s.visitorCard}>
            <Icon size={23} strokeWidth={1.6} aria-hidden="true" />
            <h3>{title}</h3>
            <p>{text}</p>
            <a href={href}>{action} <span aria-hidden="true">→</span></a>
          </li>
        ))}
      </ul>
    </section>
  );
}
