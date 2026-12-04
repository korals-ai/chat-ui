import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseQueryResult,
} from "@tanstack/react-query";
import { useAuth } from "react-oidc-context";

import { useApiClient, type ApiError } from "@/auth/apiClient";

export interface MyProvider {
  slug: string;
  display_name: string;
  status: string;
  web_url: string;
  sign_in_url: string;
  sign_in_ready: boolean;
  created_at: string;
  /** The request that created it (a proposal card's tool call id); null for
   * a koral not made self-serve. */
  client_request_id: string | null;
}

interface MyProviderCreated extends MyProvider {
  created: boolean;
}

interface MyProviderCreate {
  slug: string;
  display_name: string;
  instructions?: string;
  roles?: { name: string; content: string }[];
  client_request_id: string;
}

const MY_PROVIDERS_KEY = ["me", "providers"] as const;
export const SIGN_IN_READY_POLL_MS = 10_000;
export const BUSY_RETRY_DELAY_MS = 1_000;

export function useMyProviders(
  waitForSignInOf: string,
): UseQueryResult<MyProvider[], ApiError> {
  const auth = useAuth();
  const api = useApiClient();
  return useQuery<MyProvider[], ApiError>({
    queryKey: MY_PROVIDERS_KEY,
    queryFn: () => api.get<MyProvider[]>("/api/me/providers"),
    enabled: auth.isAuthenticated,
    refetchInterval: (query) => {
      const mine = query.state.data?.find((p) => p.slug === waitForSignInOf);
      return mine && !mine.sign_in_ready ? SIGN_IN_READY_POLL_MS : false;
    },
  });
}

export function useCreateMyProvider() {
  const api = useApiClient();
  const queryClient = useQueryClient();
  return useMutation<MyProviderCreated, ApiError, MyProviderCreate>({
    mutationFn: (body) =>
      api.post<MyProviderCreated>("/api/me/providers", body),
    retry: (failures, error) => failures < 1 && error.status === 429,
    retryDelay: BUSY_RETRY_DELAY_MS,
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: MY_PROVIDERS_KEY }),
  });
}
