const arabicPluralRules = new Intl.PluralRules("ar");

export function arabicStallCount(total: number): string {
  switch (arabicPluralRules.select(total)) {
    case "zero": return "لا توجد بسطات";
    case "one": return "بسطة واحدة";
    case "two": return "بسطتان";
    case "few": return `${total} بسطات`;
    default: return `${total} بسطة`;
  }
}
