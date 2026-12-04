import { intlLocale } from "@/i18n";
import { runtimeConfig } from "@/lib/runtimeConfig";

// Amounts arrive in hundredths of the currency's unit ("cents"). A currency
// shows Intl's own decimals for it, unless the install's config.json names
// its digits (currencyMinorDigits): a currency spent only in whole units keeps
// its hundredths in the ledger, but they are never shown.
export function formatMoney(cents: number, currency: string): string {
  const code = currency || "USD";
  const digits = runtimeConfig()?.currencyMinorDigits?.[code];
  return new Intl.NumberFormat(intlLocale() ?? "en-US", {
    style: "currency",
    currency: code,
    currencyDisplay: "narrowSymbol",
    ...(digits === undefined
      ? {}
      : { minimumFractionDigits: digits, maximumFractionDigits: digits }),
  }).format(cents / 100);
}
