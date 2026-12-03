import Image from "next/image";
import { ArrowRight, Calculator, ClipboardList, PackagePlus, Receipt, TrendingUp, Wallet } from "lucide-react";
import { uiVars } from "@/components/ui/vars";
import s from "./english-merchant-tools.module.css";

const ledger = [
  [Wallet, "Record sales payments", "See what comes in from your sales."],
  [Receipt, "Log expenses", "Keep track of what you spend on materials, packaging and other stall costs."],
  [TrendingUp, "Calculate profit", "See what is left after expenses."],
  [ClipboardList, "Read simple reports", "Get a clear summary of how your stall is doing."],
] as const;

export default function EnglishMerchantTools() {
  return (
    <section className={s.section} style={uiVars} aria-labelledby="english-merchant-tools">
      <header className={s.header}>
        <p className={s.eyebrow}>For Saudi family businesses</p>
        <h2 id="english-merchant-tools">Behind the stall</h2>
        <p>Practical tools to run your Bastah, from the day’s takings to your next batch of stock.</p>
      </header>

      <div className={s.ledger}>
        <div className={s.ledgerIntro}>
          <p className={s.eyebrow}>Your numbers at a glance</p>
          <h3>Daftari</h3>
          <p>Think of it as your stall ledger. Track sales, expenses and profit in one place, without complicated bookkeeping.</p>
          <a className={s.link} href="/en/pricing">
            Explore seller plans <ArrowRight size={16} aria-hidden="true" />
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
          <h3>Pricing</h3>
          <p>Enter what a product costs to make. Compare three suggested selling prices based on different profit margins, then choose the price that suits your stall.</p>
          <dl className={s.choices}>
            <div><dt>Budget</dt><dd>A lower price point</dd></div>
            <div><dt>Balanced</dt><dd>A middle price point</dd></div>
            <div><dt>Premium</dt><dd>A higher price point</dd></div>
          </dl>
        </article>
        <article className={s.ticket}>
          <PackagePlus className={s.icon} size={23} strokeWidth={1.7} aria-hidden="true" />
          <h3>Inventory</h3>
          <p>When a new batch arrives, add it from the product page. Record how many units came in and what you paid for them. The date is recorded automatically.</p>
          <dl className={s.choices}>
            <div><dt>Quantity</dt><dd>Units received</dd></div>
            <div><dt>Purchase price</dt><dd>Cost recorded</dd></div>
            <div><dt>Receipt date</dt><dd>Added automatically</dd></div>
          </dl>
        </article>
      </div>
      <aside className={s.muniraSeller} aria-labelledby="munira-sellers-title">
        <Image src="/images/munira-avatar.png" alt="" width={62} height={62} />
        <div>
          <h3 id="munira-sellers-title">Munira for sellers</h3>
          <p>Get help writing product descriptions and preparing stall images, depending on your seller plan.</p>
        </div>
        <a className={s.link} href="/en/pricing">See seller plans <ArrowRight size={16} aria-hidden="true" /></a>
      </aside>
      <p className={s.foot}>
        Bastah Mart takes no commission on sales. <a href="/en/pricing">Compare fixed monthly plans</a> or{" "}
        <a href="/dashboard/products">manage products (Arabic dashboard)</a>.
      </p>
    </section>
  );
}
