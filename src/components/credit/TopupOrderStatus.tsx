import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { useApiClient, type ApiError } from "@/auth/apiClient";
import { t } from "@/i18n";

import { CREDIT_QUERY_KEY } from "./useCredit";

type TopupOrderState = "credited" | "waiting" | "failed" | "needs_attention";

interface TopupOrder {
  id: string;
  state: TopupOrderState;
  amount_cents: number;
  currency: string;
  created_at: string;
}

const MESSAGE: Record<TopupOrderState, () => string> = {
  credited: () => t("settingsTopupOrderCredited"),
  waiting: () => t("settingsTopupOrderWaiting"),
  failed: () => t("settingsTopupOrderFailed"),
  needs_attention: () => t("settingsTopupOrderNeedsAttention"),
};

const TONE: Record<TopupOrderState, string> = {
  credited: "border-emerald-200 bg-emerald-50 text-emerald-900",
  waiting: "border-neutral-200 bg-neutral-50 text-neutral-700",
  failed: "border-red-200 bg-red-50 text-red-800",
  needs_attention: "border-amber-200 bg-amber-50 text-amber-900",
};

// The state of the payment-rail top-up the buyer came back from. The
// return proves nothing, so the order is read from the server and re-read
// every 5 seconds while it is still being confirmed.
export function TopupOrderStatus({ orderId }: { orderId: string }) {
  const api = useApiClient();
  const qc = useQueryClient();
  const order = useQuery<TopupOrder, ApiError>({
    queryKey: ["topup-order", orderId],
    queryFn: () =>
      api.get<TopupOrder>(`/api/tenants/me/credit/topups/${orderId}`),
    refetchInterval: (q) => (q.state.data?.state === "waiting" ? 5_000 : false),
  });
  const state = order.data?.state;
  useEffect(() => {
    if (state === "credited")
      void qc.invalidateQueries({ queryKey: CREDIT_QUERY_KEY });
  }, [state, qc]);
  if (!state) return null;
  return (
    <div
      role="status"
      data-testid="topup-order-status"
      data-state={state}
      className={`rounded border px-3 py-2 text-sm ${TONE[state]}`}
    >
      {MESSAGE[state]()}
    </div>
  );
}
