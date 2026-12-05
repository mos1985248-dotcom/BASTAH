import { redactCredentials } from "../munira/security";

const digit = "[0-9٠-٩۰-۹０-９]";
const separator = "[\\p{Zs}\\p{Cf}\\p{Pd}.,،٫٬\\t*_/]";
const numericRun = new RegExp(`${digit}(?:${separator}*${digit})+`, "gu");
const allDigits = new RegExp(digit, "gu");
const codeLabel = String.raw`(?:رمز\s+(?:التحقّ?ق|التأكيد)|\b(?:OTP|CVV|CVC|verification\s+code)\b)`;
const passwordLabel = String.raw`(?:كلم[ةه]\s+(?:المرور|السر)|\bpass(?:word|code)\b)`;
const credentialAssignment = new RegExp(String.raw`((?:${codeLabel}|${passwordLabel})[^\S\r\n]*(?:[:=：]|(?:\bis\b|هي|هو)[^\S\r\n]+))[^\S\r\n]*(?:"[^"\r\n]*"|'[^'\r\n]*'|\[رقم محجوب\]|[^\s,;،؛]+)`, "giu");
const inlineCode = new RegExp(String.raw`(${codeLabel})[^\S\r\n]+${digit}{3,10}(?!${digit})`, "giu");

export function redactSupportText(text: string): string {
  return redactCredentials(text)
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, "[بريد محجوب]")
    .replace(/\bSA(?:[\s-]*[0-9٠-٩۰-۹]){22}(?![0-9٠-٩۰-۹])/giu, "[آيبان محجوب]")
    // Redact card-like runs even when a copied or mistyped number fails checksum.
    .replace(numericRun, match => (match.match(allDigits)?.length ?? 0) >= 13 ? "[رقم محجوب]" : match)
    .replace(credentialAssignment, "$1 [محتوى محجوب]")
    .replace(inlineCode, "$1 [محتوى محجوب]");
}
