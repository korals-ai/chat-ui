import { useQuery } from "@tanstack/react-query";
import { useAuth } from "react-oidc-context";

import { useApiClient } from "@/auth/apiClient";
import { fetchMe, prewarmOnAppOpen } from "@/auth/fetchMe";
import type { MeResponse } from "@/auth/types";
import {
  isCreditExhausted,
  isServicePaused,
  useCredit,
} from "@/components/credit/useCredit";
import { api as workspaceApi } from "@/lib/api";

export function useMe() {
  const auth = useAuth();
  const api = useApiClient();
  return useQuery<MeResponse | null>({
    queryKey: ["me"],
    queryFn: async () => {
      const me = await fetchMe(api);
      prewarmOnAppOpen(me, workspaceApi.prewarmWorkspace);
      return me;
    },
    enabled: auth.isAuthenticated,
    staleTime: 30_000,
  });
}

// "paused": the koral's owner balance is empty; only the provider can fix it,
// so no member is asked to top up.
export type SendBlockReason = "billing" | "credit" | "paused";

export function useSendBlockReason(): SendBlockReason | null {
  const me = useMe();
  const credit = useCredit();
  const status = me.data?.company?.billing_status;
  if (status === "suspended") return "billing";
  if (isCreditExhausted(credit.data)) {
    return isServicePaused(credit.data) ? "paused" : "credit";
  }
  return null;
}

export function useSendBlocked() {
  return useSendBlockReason() !== null;
}
