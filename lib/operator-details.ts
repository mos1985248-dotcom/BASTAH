// Explicit public footer settings. Leave unset until the operator approves publication.
export function operatorDetails(locale: "ar" | "en", env: Record<string, string | undefined> = process.env) {
  const fields = [
    {
      key: "name",
      label: locale === "ar" ? "الجهة المشغّلة" : "Operated by",
      value: locale === "ar" ? env.SITE_OPERATOR_NAME_AR : env.SITE_OPERATOR_NAME_EN,
    },
    {
      key: "registration",
      label: locale === "ar" ? "السجل التجاري" : "Commercial registration",
      value: env.SITE_OPERATOR_CR_NUMBER,
    },
    {
      key: "tax",
      label: locale === "ar" ? "الرقم الضريبي" : "VAT number",
      value: env.SITE_OPERATOR_VAT_NUMBER,
    },
  ];
  return fields.flatMap(({ key, label, value }) => value?.trim() ? [{ key, label, value: value.trim() }] : []);
}
