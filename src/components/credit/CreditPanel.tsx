import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { t } from "@/i18n";
import { withBase } from "@/lib/basePath";

import { CreditSummary } from "./CreditSummary";
import { Topup } from "./Topup";
import { TopupOrderStatus } from "./TopupOrderStatus";
import type { TopupReturn } from "./topupInput";
import { CREDIT_QUERY_KEY, type Credit } from "./useCredit";

// The Billing page for a prepaid team: balance, top-up, and the message for
// a buyer coming back from the payment page. Coming back proves nothing —
// credit arrives from the payment company's own notice — so "success" only
// says the payment is being confirmed and keeps re-reading the balance.
export function CreditPanel({
  credit,
  tenantId,
  returned,
  order,
}: {
  credit: Credit;
  tenantId: string;
  returned: TopupReturn;
  // A payment-rail order the buyer came back from.
  order: string | null;
}) {
  const qc = useQueryClient();
  useEffect(() => {
    if (returned !== "success") return;
    const id = window.setInterval(
      () => void qc.invalidateQueries({ queryKey: CREDIT_QUERY_KEY }),
      5_000,
    );
    const stop = window.setTimeout(() => window.clearInterval(id), 120_000);
    return () => {
      window.clearInterval(id);
      window.clearTimeout(stop);
    };
  }, [returned, qc]);

  return (
    <div className="mx-auto flex max-w-md flex-col gap-6 p-6">
      <div className="flex items-baseline justify-between">
        <h1 className="text-lg font-medium">{t("settingsCreditTitle")}</h1>
        <a href={withBase("/")} className="text-sm text-blue-600 underline">
          {t("settingsBackToWorkspace")}
        </a>
      </div>
      {returned === "success" && (
        <div
          role="status"
          className="rounded border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900"
        >
          {t("settingsCreditPaymentConfirming")}
        </div>
      )}
      {returned === "cancelled" && (
        <div
          role="status"
          className="rounded border border-neutral-200 bg-neutral-50 px-3 py-2 text-sm text-neutral-700"
        >
          {t("settingsCreditTopupCancelled")}
        </div>
      )}
      {order && <TopupOrderStatus orderId={order} />}
      <CreditSummary credit={credit} />
      <Topup credit={credit} tenantId={tenantId} />
    </div>
  );
}
