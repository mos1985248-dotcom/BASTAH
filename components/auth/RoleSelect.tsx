// components/auth/RoleSelect.tsx
import { Store, ShoppingBag, Check } from "lucide-react";
import s from "./auth.module.css";

const OPTIONS = [
  { id: "SELLER", label: "تاجر", description: "افتح بسطتك", Icon: Store },
  { id: "BUYER", label: "عميل", description: "تسوّق من البسطات", Icon: ShoppingBag },
] as const;

export default function RoleSelect({
  value,
  onChange,
}: {
  value: "SELLER" | "BUYER";
  onChange: (v: "SELLER" | "BUYER") => void;
}) {
  return (
    <div className={s.roles} role="group" aria-label="نوع الحساب">
      {OPTIONS.map(({ id, label, description, Icon }) => (
        <button
          key={id}
          type="button"
          onClick={() => onChange(id)}
          aria-pressed={value === id}
          className={`${s.role} ${s.roleChoice} ${value === id ? s.roleOn : ""}`}
        >
          <span className={s.roleIcon}><Icon size={20} strokeWidth={1.7} aria-hidden="true" /></span>
          <span className={s.roleCopy}>
            <span className={s.roleName}>{label}</span>
            <span className={s.roleDescription}>{description}</span>
          </span>
          <span className={s.roleCheck} aria-hidden="true">{value === id && <Check size={13} strokeWidth={2.5} />}</span>
        </button>
      ))}
    </div>
  );
}
