import s from "../english.module.css";

export default function EnglishShopNotFound() {
  return (
    <div className={s.wrap}>
      <section className={s.section} aria-labelledby="english-shop-not-found">
        <div className={s.heading}>
          <h1 id="english-shop-not-found">Shop not found</h1>
          <p>This shop may have moved or is no longer available.</p>
        </div>
        <a className={s.cta} href="/en/marketplace?view=stores">Back to the Souk</a>
      </section>
    </div>
  );
}
