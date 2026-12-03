// components/product/StickyBuyBar.tsx — شريط الشراء الثابت (الجوال فقط)
import { sar } from "@/lib/i18n/catalog-en";
import { uiVars } from "@/components/ui/vars";
import { ShoppingCart, Check, Loader2 } from "lucide-react";
import s from "./extras.module.css";

interface Props {
  english?: boolean;
  qty: number;
  price: number;
  disabled: boolean;
  checkingOut: boolean;
  onBuyNow: () => void;
  onAddToCart: () => void;
  addingToCart: boolean;
  addedToCart: boolean;
  error: string;
}

export default function StickyBuyBar({ qty, price, disabled, checkingOut, onBuyNow, onAddToCart, addingToCart, addedToCart, error, english = false }: Props) {
  const cartLabel = english ? "Add to cart" : "أضف إلى السلة";
  return (
    <div style={uiVars}>
      {error && <div role="alert" className={s.stickyError}>{error}</div>}
      <div className={`${s.sticky} ${english ? s.stickyEnglish : ""}`} data-munira-clear>
        <button type="button" className={s.stickyCart} onClick={onAddToCart} disabled={disabled || addingToCart} aria-label={addedToCart ? (english ? "Added to cart" : "أُضيف للسلة") : cartLabel} title={cartLabel}>
          {addingToCart ? <Loader2 size={21} aria-hidden="true" /> : addedToCart ? <Check size={21} aria-hidden="true" /> : <ShoppingCart size={21} aria-hidden="true" />}
        </button>
        <button type="button" className={s.stickyBuy} onClick={onBuyNow} disabled={disabled || addingToCart}>
          {english ? (checkingOut ? "Opening checkout…" : `Buy now · ${sar(price * qty)}`) : (checkingOut ? "جاري التحويل لصفحة الدفع..." : `اشترِ الآن — ${(price * qty).toFixed(2)} ر.س`)}
        </button>
      </div>
    </div>
  );
}
