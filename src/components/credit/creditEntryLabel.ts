import { t } from "@/i18n";

import type { CreditEntry } from "./useCredit";

// Plain words for a team member: where the credit came from, never ledger terms.
export function creditEntryLabel(
  entry: CreditEntry,
  productName: string,
): string {
  const removed = entry.amount_cents < 0;
  // Compute (the team's computers, apps and sandboxes, by the hour) is one
  // line of its own; every other debit is model use.
  if (entry.kind === "debit" && entry.usage === "compute")
    return t("settingsCreditEntryCompute");
  if (entry.kind === "debit") return t("settingsCreditEntryUsage");
  if (entry.dispute === "opened") return t("settingsCreditEntryDisputed");
  if (entry.dispute === "won") return t("settingsCreditEntryDisputeWon");
  if (entry.kind === "topup")
    return t(
      removed ? "settingsCreditEntryTopupRefunded" : "settingsCreditEntryTopup",
    );
  if (entry.grant_source === "offline_payment") {
    return t(
      removed
        ? "settingsCreditEntryPaymentReversed"
        : "settingsCreditEntryPaymentReceived",
    );
  }
  if (productName)
    return t(
      removed
        ? "settingsCreditEntryGiftFromRemoved"
        : "settingsCreditEntryGiftFrom",
      { name: productName },
    );
  return t(
    removed ? "settingsCreditEntryBonusRemoved" : "settingsCreditEntryBonus",
  );
}
