import { imageGenerationEnabled } from "@/lib/munira/image-policy";
import Image from "next/image";
import MuniraChat from "@/components/home/MuniraChat";
import { ArrowRight, Calculator, ClipboardList, ImageIcon, PackagePlus, PenLine, Receipt, TrendingUp, Wallet } from "lucide-react";
import { uiVars } from "@/components/ui/vars";
import s from "./english-merchant-tools.module.css";

const ledger = [
  [Wallet, "Sales payments", "Money received from sales."],
  [Receipt, "Expense tracking", "Materials, packaging and other stall costs."],
  [TrendingUp, "Profit calculation", "Earnings after expenses."],
  [ClipboardList, "Simple reports", "A clear summary of how your stall is doing."],
] as const;

export default function EnglishMerchantTools() {
  return (
    <section data-section-reveal="" className={s.section} style={uiVars} aria-labelledby="english-merchant-tools">
      <header className={s.header}>
        <p className={s.eyebrow}>For Saudi family businesses</p>
        <h2 id="english-merchant-tools">Behind the stall</h2>
        <p>Practical tools to run your Bastah, from the day’s takings to your next batch of stock.</p>
      </header>

      <div className={s.ledger}>
        <div className={s.ledgerIntro}>
          <p className={s.eyebrow}>Your numbers at a glance</p>
          <h3>Daftari</h3>
          <p>Your stall ledger for sales, expenses and profit in one place, without complicated bookkeeping.</p>
          <a className={s.link} href="/en/pricing">
            Seller plans <ArrowRight size={16} aria-hidden="true" />
          </a>
        </div>
        <div className={s.ledgerPage}>
          <p className={s.ledgerLabel}>The Bastah ledger</p>
          <ul className={s.ledgerEntries}>
            {ledger.map(([Icon, label, detail]) => (
              <li key={label}>
                <Icon size={19} strokeWidth={1.7} aria-hidden="true" />
                <div><strong>{label}</strong><p>{detail}</p></div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className={s.tools}>
        <article className={s.ticket}>
          <Calculator className={s.icon} size={23} strokeWidth={1.7} aria-hidden="true" />
          <h3>Price calculator</h3>
          <p>Product cost and a comparison of three selling prices based on different profit margins.</p>
          <dl className={s.choices}>
            <div><dt>Budget</dt><dd>A lower price point</dd></div>
            <div><dt>Balanced</dt><dd>A middle price point</dd></div>
            <div><dt>Premium</dt><dd>A higher price point</dd></div>
          </dl>
        </article>
        <article className={s.ticket}>
          <PackagePlus className={s.icon} size={23} strokeWidth={1.7} aria-hidden="true" />
          <h3>Inventory</h3>
          <p>Stock and purchase costs are recorded on the product page as each batch arrives. The date is saved automatically.</p>
          <dl className={s.choices}>
            <div><dt>Quantity</dt><dd>Units received</dd></div>
            <div><dt>Purchase price</dt><dd>Cost recorded</dd></div>
            <div><dt>Receipt date</dt><dd>Added automatically</dd></div>
          </dl>
        </article>
      </div>
      <article className={s.muniraSeller} aria-labelledby="munira-sellers-title">
        <div className={s.muniraPortrait}>
          <Image src="/images/munira-avatar.png" alt="Munira" width={320} height={320} sizes="(max-width: 767px) 132px, 244px" />
        </div>
        <div className={s.muniraCopy}>
          <p className={s.eyebrow}>Your stall’s AI assistant</p>
          <h3 id="munira-sellers-title">Munira for sellers</h3>
          <p className={s.muniraLead}>Product listing drafts based on the details that make each product different.</p>
          <ul className={s.muniraFeatures}>
            <li>
              <PenLine size={19} strokeWidth={1.7} aria-hidden="true" />
              <div><strong>Product listing drafts</strong><p>Ideas for product names and draft descriptions in your own voice.</p></div>
            </li>
            <li>
              <ImageIcon size={19} strokeWidth={1.7} aria-hidden="true" />
              <div>
                <div className={s.muniraFeatureHead}><strong>Generate product images</strong>{!imageGenerationEnabled() && <span className={s.muniraBadge}>Coming soon</span>}</div>
                {!imageGenerationEnabled() && <p>Image generation isn’t available yet.</p>}
              </div>
            </li>
          </ul>
          <div className={s.muniraActions}>
            <a className={s.muniraCta} href="#seller-plans">Munira by plan <ArrowRight size={17} aria-hidden="true" /></a>
            <p>Message allowances vary by plan.</p>
          </div>
        </div>
      </article>
      <div className={s.muniraExample}><MuniraChat locale="en" /></div>
      <p className={s.foot}>
        Bastah Mart takes no commission on sales. <a href="/en/pricing">Fixed monthly plans</a> or{" "}
        <a href="/en/seller/products">product management</a>.
      </p>
    </section>
  );
}
