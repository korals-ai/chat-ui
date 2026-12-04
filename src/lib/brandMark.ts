import { product, runtimeConfig } from "@/lib/runtimeConfig";

// True when the header has a mark to show: the install theme's, or the
// provider's own logo.
export function hasBrandMark(): boolean {
  return runtimeConfig()?.theme?.markUrl != null || !!product().logoUrl;
}
