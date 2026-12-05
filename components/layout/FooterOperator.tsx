import { operatorDetails } from "@/lib/operator-details";

export default function FooterOperator({ locale, className }: { locale: "ar" | "en"; className?: string }) {
  const fields = operatorDetails(locale);
  if (!fields.length) return null;
  return (
    <dl className={className} aria-label={locale === "ar" ? "بيانات الجهة المشغّلة" : "Operator details"}>
      {fields.map(({ key, label, value }) => (
        <div key={key}>
          <dt>{label}:</dt>
          <dd><bdi>{value}</bdi></dd>
        </div>
      ))}
    </dl>
  );
}
