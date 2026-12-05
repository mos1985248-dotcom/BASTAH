"use client";

import { useState } from "react";
import GuestCheckoutForm from "@/components/product/GuestCheckoutForm";
import GuestProductSummary from "@/components/product/GuestProductSummary";
import { lineKey, removePurchasedGuestLines, updateGuestCartLine, useGuestCart, type GuestCartLine } from "@/lib/guest-cart";
import { displayStoreName } from "@/lib/i18n/store-name-en";
import s from "@/components/product/guest-checkout.module.css";

export default function GuestCart({english=false}:{english?:boolean}={}) {
  const tr=(ar:string,en:string)=>english?en:ar;
  const lines = useGuestCart();
  const [checkout, setCheckout] = useState<GuestCartLine[]>([]);
  const [error, setError] = useState(false);
  const stores = new Map<string, GuestCartLine[]>();
  for (const line of lines) {
    const group = stores.get(line.storeId);
    if (group) group.push(line);
    else stores.set(line.storeId, [line]);
  }

  function mutate(action: () => void) {
    try { action(); setError(false); } catch { setError(true); }
  }

  return (
    <section className={s.form}>
      <h2>{tr("سلة التسوق","Shopping cart")}</h2>
      <a href={english?"/en/login?redirect=%2Fen%2Fcart":"/login?redirect=%2Fcart"}>{tr("تسجيل الدخول","Sign in")}</a>
      {error && <p role="alert">{tr("تعذّر تحديث السلة في هذا المتصفح.","Unable to update the cart in this browser.")}</p>}
      {lines.length === 0 && checkout.length === 0 && <p>{tr("سلتك فارغة.","Your cart is empty.")} <a href={english?"/en/marketplace":"/marketplace"}>{tr("تصفّح السوق","Explore the souk")}</a></p>}
      {checkout.length > 0 ? (
        <>
          <button type="button" onClick={() => setCheckout([])}>{tr("العودة إلى السلة","Back to cart")}</button>
          <GuestCheckoutForm storeId={checkout[0].storeId} items={checkout} redirectPath={english?"/en/cart":"/cart"} english={english}
            onComplete={() => mutate(() => removePurchasedGuestLines(checkout))} />
        </>
      ) : Array.from(stores, ([storeId, items]) => (
        <section key={storeId} className={s.form}>
          <h3><bdi>{english ? displayStoreName({ nameAr: items[0].storeNameAr ?? items[0].storeName, nameEn: items[0].storeNameEn }) : items[0].storeNameAr ?? items[0].storeName}</bdi></h3>
          <ul className={s.cartItems}>
            {items.map((item) => (
              <li key={lineKey(item)}>
                <GuestProductSummary item={item} english={english} />
                <label>{tr("الكمية","Quantity")}
                  <select value={item.quantity} onChange={(event) => mutate(() => updateGuestCartLine(item, Number(event.target.value)))}>
                    {Array.from({ length: Math.min(item.maxQuantity, 99) }, (_, index) =>
                      <option key={index + 1} value={index + 1}>{index + 1}</option>)}
                  </select>
                </label>
                <button type="button" onClick={() => mutate(() => updateGuestCartLine(item, 0))}>{tr("حذف","Remove")}</button>
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => setCheckout(items)}>{tr("التوصيل وإكمال الطلب كزائر","Delivery and guest checkout")}</button>
        </section>
      ))}
    </section>
  );
}
