import { intlLocale } from "@/i18n";
import { runtimeConfig } from "@/lib/runtimeConfig";

// Amounts arrive in hundredths of the currency's unit ("cents"). A currency
// shows Intl's own decimals for it, unless the install's config.json names
// its digits (currencyMinorDigits): a currency spent only in whole units keeps
// its hundredths in the ledger, but they are never shown. A negative amount
// keeps its minus sign (an overdrawn balance reads as one), except one that
// rounds to zero at the shown digits: that reads as zero, never "-0".
export function formatMoney(cents: number, currency: string): string {
  const code = currency || "USD";
  const digits = runtimeConfig()?.currencyMinorDigits?.[code];
  const format = new Intl.NumberFormat(intlLocale() ?? "en-US", {
    style: "currency",
    currency: code,
    currencyDisplay: "narrowSymbol",
    ...(digits === undefined
      ? {}
      : { minimumFractionDigits: digits, maximumFractionDigits: digits }),
  });
  const amount = cents / 100;
  const shownDigits = format.resolvedOptions().maximumFractionDigits ?? 2;
  return format.format(Number(amount.toFixed(shownDigits)) === 0 ? 0 : amount);
}
