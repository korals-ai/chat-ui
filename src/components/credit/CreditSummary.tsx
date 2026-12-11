import { t, type MessageKey } from "@/i18n";
import { formatMoney } from "@/lib/formatMoney";
import { product } from "@/lib/runtimeConfig";
import { cn } from "@/lib/utils";

import { creditEntryLabel } from "./creditEntryLabel";
import {
  creditLevel,
  isCreditNegative,
  isServicePaused,
  type Credit,
  type CreditLevel,
} from "./useCredit";

const LEVEL_NOTE: Record<CreditLevel, MessageKey | null> = {
  ok: null,
  low: "settingsCreditLow",
  empty: "settingsCreditEmpty",
};

export function CreditSummary({ credit }: { credit: Credit }) {
  const level = creditLevel(credit);
  const negative = isCreditNegative(credit);
  // A shut gate on a balance below zero says a top-up must cover the debt;
  // the owner-balance pause keeps its own wording.
  const noteKey: MessageKey | null =
    level === "empty" && negative && !isServicePaused(credit)
      ? "settingsCreditNegative"
      : LEVEL_NOTE[level];
  const productName = product().name;
  return (
    <div className="flex flex-col gap-3">
      <div>
        <div className="text-xs text-[var(--color-text-muted)]">
          {t("settingsCreditRemaining")}
        </div>
        <div
          className={cn(
            "text-2xl font-medium",
            negative
              ? "text-red-700 dark:text-red-400"
              : "text-[var(--color-text)]",
          )}
          data-testid="credit-balance"
          data-negative={negative || undefined}
        >
          <bdi>{formatMoney(credit.balance_cents, credit.currency)}</bdi>
        </div>
        {noteKey && (
          <div className="mt-1 text-xs text-amber-800">{t(noteKey)}</div>
        )}
      </div>
      {credit.recent.length > 0 && (
        <ul
          className="flex flex-col gap-1 text-xs"
          aria-label={t("settingsCreditRecentActivity")}
        >
          {credit.recent.slice(0, 8).map((e, i) => (
            <li
              key={`${e.created_at}-${i}`}
              className="flex justify-between text-[var(--color-text-dim)]"
            >
              <span>
                {t("settingsCreditEntryLine", {
                  label: creditEntryLabel(e, productName),
                  date: new Date(e.created_at).toLocaleDateString(),
                })}
              </span>
              <span className="tabular-nums">
                {e.amount_cents > 0 ? "+" : ""}
                {formatMoney(e.amount_cents, credit.currency)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
