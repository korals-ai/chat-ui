import { useQuery } from "@tanstack/react-query";

import type { ApiError } from "@/api/client";
import type { ProviderClient, ProviderPricing } from "./providerApi";

export const pricingKey = ["provider-console", "pricing"] as const;

export function useProviderPricing(client: ProviderClient) {
  return useQuery<ProviderPricing, ApiError>({
    queryKey: pricingKey,
    queryFn: () => client.getPricing(),
    retry: false,
  });
}
